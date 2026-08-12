/**
 * i18n audit — find every t("...") / t('...') / t(`...`) / <Trans i18nKey>
 * used across the frontend and check it resolves against the merged English
 * bundle (same loading logic as src/i18n.js). Also reports per-language
 * coverage so we know which locales fall back to English for which keys.
 *
 * Usage:
 *   node scripts/audit-i18n.mjs            # full audit (missing keys + coverage)
 *   node scripts/audit-i18n.mjs --keys     # only missing-key report
 *   node scripts/audit-i18n.mjs --langs    # only per-language coverage
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const srcDir = path.join(root, "src");
const localesDir = path.join(srcDir, "locales");

const args = process.argv.slice(2);
const onlyKeys = args.includes("--keys");
const onlyLangs = args.includes("--langs");

// ---------- same loading logic as src/i18n.js ----------
function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function deepMerge(a, b) {
  if (!isPlainObject(a)) return isPlainObject(b) ? { ...b } : b;
  if (!isPlainObject(b)) return b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = deepMerge(out[k], v);
  return out;
}
function loadNamespace(raw, ns) {
  if (!isPlainObject(raw)) return raw;
  const { _meta, ...rest } = raw;
  const keys = Object.keys(rest);
  if (keys.length === 1 && isPlainObject(rest[keys[0]])) {
    return rest[keys[0]];
  }
  if (isPlainObject(rest[ns])) {
    let out = { ...rest[ns] };
    for (const [k, v] of Object.entries(rest)) {
      if (k === ns || !isPlainObject(v)) continue;
      out = deepMerge(out, { [k]: v });
    }
    return out;
  }
  return rest;
}
function loadBundleContent(raw) {
  if (!isPlainObject(raw)) return raw;
  const { _meta, ...rest } = raw;
  return rest;
}
function stripBom(s) {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}
function readJSON(p) {
  return JSON.parse(stripBom(fs.readFileSync(p, "utf8")));
}
function buildResources() {
  const resources = {};
  const bundles = {};
  for (const lang of fs.readdirSync(localesDir)) {
    const dir = path.join(localesDir, lang);
    if (!fs.statSync(dir).isDirectory()) continue;
    if (!resources[lang]) resources[lang] = {};
    if (!bundles[lang]) bundles[lang] = [];
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
      const ns = f.replace(/\.json$/, "");
      const raw = readJSON(path.join(dir, f));
      resources[lang][ns] = loadNamespace(raw, ns);
      bundles[lang].push(loadBundleContent(raw));
    }
    let merged = {};
    for (const value of bundles[lang]) {
      merged = deepMerge(merged, value);
    }
    resources[lang].common = merged;
  }
  return resources;
}
const resources = buildResources();

// ---------- collect every leaf path of an object ----------
function collectLeaves(obj, prefix = "", out = []) {
  if (isPlainObject(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      if (k === "_meta") continue;
      const p = prefix ? `${prefix}.${k}` : k;
      if (isPlainObject(v)) collectLeaves(v, p, out);
      else out.push(p);
    }
  }
  return out;
}
const enLeaves = new Set(collectLeaves(resources.en.common));

// ---------- extract t() keys from source files ----------
function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, acc);
    else if (/\.(jsx?|tsx?)$/.test(entry.name)) acc.push(p);
  }
  return acc;
}
const KEY_RE = /(?<![A-Za-z0-9_$.])t\(\s*["'`]([^"'`]+)["'`]/g;
const TRANS_RE = /i18nKey=["'`]([^"'`]+)["'`]/g;

const usedKeys = new Set();
const byFile = {};
for (const file of walk(srcDir)) {
  if (path.basename(file) === "i18n.js") continue; // config, not a consumer
  const text = fs.readFileSync(file, "utf8");
  const found = new Set();
  for (const m of text.matchAll(KEY_RE)) found.add(m[1]);
  for (const m of text.matchAll(TRANS_RE)) found.add(m[1]);
  for (const k of found) {
    usedKeys.add(k);
    (byFile[k] ??= []).push(path.relative(root, file).replace(/\\/g, "/"));
  }
}

// ---------- report ----------
function resolve(key, merged) {
  // Colon-prefixed namespaces: "assessments:arena_time_up". Guard against
  // colons inside labels/URLs by requiring no whitespace around the split.
  const ci = key.indexOf(":");
  if (ci > 0 && !key.includes(" ") && !key.includes("{")) {
    const ns = key.slice(0, ci);
    const rest = key.slice(ci + 1);
    return resources.en[ns] ? leafGet(resources.en[ns], rest) : undefined;
  }
  return leafGet(merged, key);
}
function leafGet(obj, pathStr) {
  let cur = obj;
  for (const part of pathStr.split(".")) {
    if (!isPlainObject(cur)) return undefined;
    cur = cur[part];
    if (cur === undefined) return undefined;
  }
  return cur;
}

if (!onlyLangs) {
  const unresolved = [...usedKeys].filter((k) => resolve(k, resources.en.common) === undefined);
  // Template-literal keys (t(`home.paths_${i}_title`)) are dynamic by design
  // and resolve at runtime to real keys — report them separately.
  const dynamic = unresolved.filter((k) => k.includes("${"));
  const missing = unresolved.filter((k) => !k.includes("${"));
  const suspicious = [...usedKeys].filter((k) => k.includes("{{") || k.includes(" ") || k === "");

  console.log(`\n=== i18n AUDIT ===`);
  console.log(`used keys: ${usedKeys.size}`);
  console.log(`en bundle leaves: ${enLeaves.size}`);

  if (missing.length) {
    console.log(`\n❌ MISSING KEYS (${missing.length}) — would render as raw keys:`);
    for (const k of missing.sort()) {
      console.log(`  ${k}`);
      console.log(`      used in: ${(byFile[k] || []).join(", ")}`);
    }
  } else {
    console.log(`\n✅ All ${usedKeys.size} used keys resolve in the English bundle.`);
  }

  if (dynamic.length) {
    console.log(`\nℹ️  ${dynamic.length} dynamic template keys (assumed OK — resolve at runtime):`);
    console.log(`   ${dynamic.map((k) => k.slice(0, 70)).join(", ")}`);
  }

  if (suspicious.length) {
    console.log(`\n⚠️  suspicious keys (dynamic/interpolated — check manually):`);
    for (const k of suspicious) console.log(`  ${k} — ${(byFile[k] || []).join(", ")}`);
  }
}

if (!onlyKeys) {
  // Exclude dynamic template keys from coverage — they resolve at runtime.
  const staticKeys = [...usedKeys].filter((k) => !k.includes("${"));
  console.log(`\n=== PER-LANGUAGE COVERAGE (static keys that fall back to English) ===`);
  const langs = Object.keys(resources).sort();
  for (const lang of langs) {
    if (lang === "en") continue;
    const merged = resources[lang].common;
    const missingForLang = staticKeys.filter((k) => resolve(k, merged) === undefined);
    const pct = staticKeys.length
      ? Math.round(((staticKeys.length - missingForLang.length) / staticKeys.length) * 100)
      : 100;
    const status = missingForLang.length === 0 ? "✅" : pct >= 95 ? "⚠️" : "❌";
    console.log(`  ${status} ${lang}: ${pct}% (${staticKeys.length - missingForLang.length}/${staticKeys.length} keys, ${missingForLang.length} missing)`);
    if (missingForLang.length && missingForLang.length <= 40) {
      console.log(`       missing: ${missingForLang.slice(0, 40).sort().join(", ")}`);
    }
  }
}
console.log("");
