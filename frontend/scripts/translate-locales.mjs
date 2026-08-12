/**
 * Fill incomplete i18n locale files using Google Translate (free gtx endpoint).
 *
 * Usage:
 *   node scripts/translate-locales.mjs              # all target langs
 *   node scripts/translate-locales.mjs ta kn ml     # specific langs
 *   node scripts/translate-locales.mjs --force ta   # re-translate even if already different
 *   node scripts/translate-locales.mjs --fresh ta   # ignore existing files, regenerate everything
 *   node scripts/translate-locales.mjs --ns assessments hi te   # only specific namespaces
 *
 * Preserves {{mustache}} placeholders and skips pure brand/code tokens.
 * Strips BOM when reading and never writes a BOM.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.join(__dirname, "..", "src", "locales");

const ALL_LANGS = ["hi", "te", "ta", "kn", "ml", "mr", "gu", "pa", "bn"];
// Namespace files that should be translated alongside common.json.
const NAMESPACES = [
  "common",
  "admin",
  "assessments",
  "auth",
  "components",
  "contests",
  "leaderboard",
  "notif",
  "problems",
  "profile",
  "support",
];
const CONCURRENCY = 6;
const RETRIES = 4;

const args = process.argv.slice(2);
const force = args.includes("--force") || args.includes("--fresh");
const fresh = args.includes("--fresh");
const nsArg = args.indexOf("--ns");
const onlyNamespaces = nsArg >= 0 ? args.slice(nsArg + 1).filter((a) => NAMESPACES.includes(a)) : null;
const targets = args.filter((a) => a !== "--force" && a !== "--fresh" && a !== "--ns" && !NAMESPACES.includes(a) && ALL_LANGS.includes(a));
const langs = targets.length ? targets : ALL_LANGS;
const namespaces = onlyNamespaces && onlyNamespaces.length ? onlyNamespaces : NAMESPACES;

function readJSON(file) {
  if (!fs.existsSync(file)) return null;
  let raw = fs.readFileSync(file, "utf8");
  if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
  return JSON.parse(raw);
}

/** Tokens that should stay English (brand / codes / units). */
const SKIP_EXACT = new Set([
  "CodeArena",
  "XP",
  "ID",
  "PDF",
  "CSV",
  "QR",
  "URL",
  "API",
  "OK",
  "AI",
  "HTML",
  "CSS",
  "SQL",
  "C++",
  "Java",
  "Python",
  "JavaScript",
  "A-Z",
  "Z-A",
]);

function isSkippable(s) {
  if (s == null || typeof s !== "string") return true;
  const t = s.trim();
  if (!t) return true;
  if (SKIP_EXACT.has(t)) return true;
  // Pure punctuation / numbers / symbols
  if (!/[A-Za-z\u00C0-\u024F]/.test(t)) return true;
  // Only placeholders like "{{count}}"
  if (/^\{\{[^}]+\}\}$/.test(t)) return true;
  return false;
}

/** Protect {{vars}} so Google doesn't mangle them. */
function protect(text) {
  const slots = [];
  const protectedText = text.replace(/\{\{[^}]+\}\}/g, (m) => {
    const i = slots.length;
    slots.push(m);
    return `⟦${i}⟧`;
  });
  return { protectedText, slots };
}

function restore(text, slots) {
  return text.replace(/⟦(\d+)⟧/g, (_, n) => slots[Number(n)] ?? _).replace(/\[\[(\d+)\]\]/g, (_, n) => slots[Number(n)] ?? _);
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function googleTranslate(text, tl, attempt = 0) {
  const { protectedText, slots } = protect(text);
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
    encodeURIComponent(tl) +
    "&dt=t&q=" +
    encodeURIComponent(protectedText);
  try {
    const res = await fetch(url);
    if (!res.ok) {
      if (attempt < RETRIES && (res.status === 429 || res.status >= 500)) {
        await sleep(400 * (attempt + 1) * (attempt + 1));
        return googleTranslate(text, tl, attempt + 1);
      }
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const joined = (data[0] || []).map((row) => row?.[0] || "").join("");
    return restore(joined, slots) || text;
  } catch (err) {
    if (attempt < RETRIES) {
      await sleep(500 * (attempt + 1));
      return googleTranslate(text, tl, attempt + 1);
    }
    console.warn(`  translate failed for "${text.slice(0, 40)}…": ${err.message}`);
    return text;
  }
}

function collectLeaves(obj, path = [], out = []) {
  if (obj == null || typeof obj !== "object" || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (k === "_meta") continue;
    const p = [...path, k];
    if (typeof v === "string") out.push({ path: p, value: v });
    else if (v && typeof v === "object" && !Array.isArray(v)) collectLeaves(v, p, out);
  }
  return out;
}

function setAt(obj, path, value) {
  let cur = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const k = path[i];
    if (cur[k] == null || typeof cur[k] !== "object") cur[k] = {};
    cur = cur[k];
  }
  cur[path[path.length - 1]] = value;
}

function getAt(obj, path) {
  let cur = obj;
  for (const k of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[k];
  }
  return cur;
}

/** Deep clone of en structure, overlaying existing translations. */
function cloneTree(base) {
  return JSON.parse(JSON.stringify(base));
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function translateLang(en, lang, ns = "common") {
  const outPath = path.join(localesDir, lang, `${ns}.json`);
  const existing = fresh ? {} : readJSON(outPath) || {};

  const tree = cloneTree(en);
  const leaves = collectLeaves(en);
  const jobs = [];

  for (const leaf of leaves) {
    const enVal = leaf.value;
    const cur = getAt(existing, leaf.path);
    const alreadyTranslated = !fresh && typeof cur === "string" && cur.trim() !== "" && cur !== enVal;

    if (alreadyTranslated) {
      setAt(tree, leaf.path, cur);
      continue;
    }
    if (isSkippable(enVal)) {
      setAt(tree, leaf.path, enVal);
      continue;
    }
    jobs.push(leaf);
  }

  console.log(`[${lang}/${ns}] translating ${jobs.length} / ${leaves.length} strings…`);

  let done = 0;
  await mapPool(jobs, CONCURRENCY, async (leaf) => {
    const translated = await googleTranslate(leaf.value, lang);
    setAt(tree, leaf.path, translated);
    done++;
    if (done % 50 === 0 || done === jobs.length) {
      process.stdout.write(`  [${lang}/${ns}] ${done}/${jobs.length}\r`);
    }
  });
  console.log(`  [${lang}/${ns}] ${jobs.length}/${jobs.length} done`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(tree, null, 2) + "\n", "utf8");
  console.log(`[${lang}/${ns}] wrote ${outPath}`);
}

const enPath = path.join(localesDir, "en", "common.json");
const en = readJSON(enPath);

console.log(`Translating locales via Google Translate → ${langs.join(", ")}${fresh ? " (fresh)" : ""} ns: ${namespaces.join(", ")}`);
for (const lang of langs) {
  for (const ns of namespaces) {
    const nsPath = path.join(localesDir, "en", `${ns}.json`);
    if (!fs.existsSync(nsPath)) continue;
    const source = readJSON(nsPath);
    if (!source) continue;
    await translateLang(source, lang, ns);
  }
}
console.log("All done.");
