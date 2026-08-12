import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const localeFiles = import.meta.glob("./locales/*/*.json", { eager: true });

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/**
 * Deep-merge `b` into `a` and return a new object.
 * Both sides are objects → merged recursively. Otherwise `b` wins.
 */
function deepMerge(a, b) {
  if (!isPlainObject(a)) return isPlainObject(b) ? { ...b } : b;
  if (!isPlainObject(b)) return b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = deepMerge(out[k], v);
  }
  return out;
}

/**
 * Load a file for the namespace registry (used by colon-prefixed lookups like
 * t("admin:cert_analytics.title") or t("assessments:arena_time_up")).
 *
 *  1. Envelope files (en/admin.json): { "_meta", "admin": {...} } → unwrap to
 *     the inner object so "admin" resolves to { review_queue, support, ... }.
 *  2. Bundle files (en/common.json, en/profile.json): many top-level keys →
 *     "_meta" stripped, everything preserved.
 *  3. Flat files (en/assessments.json): { "_meta", "arena_time_up": "..." } →
 *     "_meta" stripped, flat keys preserved.
 *
 * Note: for common.json the "common" key exists at top level, so this unwraps
 * to that sub-object — but the merge loop below overwrites the final
 * "common" namespace with the full merged bundle, so t("common:...") and
 * useTranslation("common") always see everything.
 */
function loadNamespace(raw, ns) {
  if (!isPlainObject(raw)) return raw;
  const { _meta, ...rest } = raw;
  const keys = Object.keys(rest);
  // Single-key envelopes ({ "admin": {...} }) unwrap to their inner object.
  if (keys.length === 1 && isPlainObject(rest[keys[0]])) {
    return rest[keys[0]];
  }
  // Multi-key files unwrap to the sub-object that matches the file's own
  // namespace name (contests.json → the inner "contests" object) so
  // t("contests:join.open_code") resolves against contests.join.open_code.
  // Sibling sub-namespaces (top-level "rooms", "join" in contests.json) are
  // merged in so both conventions resolve.
  if (isPlainObject(rest[ns])) {
    let out = { ...rest[ns] };
    for (const [k, v] of Object.entries(rest)) {
      if (k === ns || !isPlainObject(v)) continue;
      out = deepMerge(out, { [k]: v });
    }
    return out;
  }
  // Everything else (flat files, bundles) is kept as-is.
  return rest;
}

/**
 * Load a file for the merged default bundle. Here envelope keys are KEPT so
 * dotted lookups like t("comp.mgr_title") / t("admin.review_queue.approve")
 * resolve: components.json → { comp: {...} } stays under "comp".
 */
function loadBundleContent(raw) {
  if (!isPlainObject(raw)) return raw;
  const { _meta, ...rest } = raw;
  return rest;
}

const resources = {};
const bundles = {};
for (const [filePath, mod] of Object.entries(localeFiles)) {
  const match = filePath.match(/\.\/locales\/([^/]+)\/(.+)\.json$/);
  if (!match) continue;
  const [, lang, file] = match;
  const ns = file.replace(/\.json$/, "");
  const raw = mod.default || mod;
  if (!resources[lang]) resources[lang] = {};
  if (!bundles[lang]) bundles[lang] = [];
  // Namespace registry (for t("ns:key")).
  resources[lang][ns] = loadNamespace(raw);
  // Bundle content (for t("key.with.dots") via the merged default namespace).
  bundles[lang].push(loadBundleContent(raw));
}

/**
 * Build the merged "common" bundle for every language. Components call
 * t("dashboard.welcome_back") / t("contests.lobby.ready") / t("comp.mgr_title")
 * with the default namespace, so every namespace from every file is merged
 * into one object reachable as a dotted key.
 */
for (const lang of Object.keys(resources)) {
  let merged = {};
  for (const value of bundles[lang] || []) {
    merged = deepMerge(merged, value);
  }
  resources[lang].common = merged;
}

const savedLang = localStorage.getItem("i18nextLng") || "en";

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: "en",
  fallbackNS: ["common"],
  ns: Object.keys(resources.en || { common: true }),
  defaultNS: "common",
  // Never render a raw key: resolve objects/arrays (returnObjects), keep
  // empty strings, and fall back to English for anything missing.
  returnObjects: true,
  returnNull: false,
  returnEmptyString: false,
  interpolation: { escapeValue: false },
  missingKeyHandler: (lng, ns, key) => {
    if (import.meta.env?.DEV) {
      console.warn(`[i18n] missing key "${key}" in namespace "${ns}" (${lng})`);
    }
  },
});

i18n.on("languageChanged", (lng) => {
  localStorage.setItem("i18nextLng", lng);
  document.documentElement.lang = lng;
});

// Set initial document language
document.documentElement.lang = savedLang;

export default i18n;
