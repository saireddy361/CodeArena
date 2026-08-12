import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { LANGUAGES } from "../components/LanguageSelector";
import en from "../locales/en/common.json";
import hi from "../locales/hi/common.json";
import te from "../locales/te/common.json";
import ta from "../locales/ta/common.json";
import kn from "../locales/kn/common.json";
import ml from "../locales/ml/common.json";
import mr from "../locales/mr/common.json";
import gu from "../locales/gu/common.json";
import pa from "../locales/pa/common.json";
import bn from "../locales/bn/common.json";
import "./settings.css";

const BUNDLES = { en, hi, te, ta, kn, ml, mr, gu, pa, bn };

const SAMPLE_KEYS = [
  "home.hero_title",
  "home.hero_subtitle",
  "nav.dashboard",
  "nav.problems",
  "nav.assessments",
  "nav.profile",
];

const SUGGESTED_CODES = ["hi", "bn", "ta", "mr"];

function deepGet(obj, path) {
  return path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
}

function readRecent() {
  try {
    return JSON.parse(localStorage.getItem("ca:recent-langs") || "[]");
  } catch {
    return [];
  }
}

function writeRecent(code) {
  const next = [code, ...readRecent().filter((c) => c !== code)].slice(0, 4);
  localStorage.setItem("ca:recent-langs", JSON.stringify(next));
}

export default function LanguageSettings() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isAuthed = !!localStorage.getItem("token");
  const current = (i18n.language || "en").split("-")[0];
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(current);
  const [applying, setApplying] = useState(false);

  const recent = useMemo(
    () => readRecent().map((code) => LANGUAGES.find((l) => l.code === code)).filter(Boolean),
    []
  );
  const suggested = useMemo(
    () => SUGGESTED_CODES.map((code) => LANGUAGES.find((l) => l.code === code)).filter(Boolean),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.native.toLowerCase().includes(q) ||
        l.country.toLowerCase().includes(q)
    );
  }, [query]);

  const selectedLang = LANGUAGES.find((l) => l.code === selected) || LANGUAGES[0];
  const changed = selected !== current;

  const applyLanguage = async () => {
    setApplying(true);
    try {
      await i18n.changeLanguage(selected);
      writeRecent(selected);
      toast.success(t("messages.settings_saved"));
      navigate(-1);
    } catch {
      toast.error(t("messages.failed_save"));
    } finally {
      setApplying(false);
    }
  };

  const renderChips = (list) =>
    list.length === 0 ? (
      <p className="lang-empty">{t("settings.empty")}</p>
    ) : (
      <div className="lang-grid">
        {list.map((l) => (
          <button
            key={l.code}
            type="button"
            className={`lang-chip ${selected === l.code ? "selected" : ""}`}
            onClick={() => setSelected(l.code)}
            aria-pressed={selected === l.code}
          >
            <span className="lang-flag" aria-hidden="true">{l.flag}</span>
            <span className="lang-meta">
              <span className="lang-native">{l.native}</span>
              <span className="lang-label">
                {l.label} · {l.country}
              </span>
            </span>
          </button>
        ))}
      </div>
    );

  const sectionTitle = (key, count) => (
    <h3 className="lang-section-title">
      {t(key)}
      {count != null && <span className="lang-section-count">{count}</span>}
    </h3>
  );

  const content = (
    <div className="settings-sheet">
      <header className="page-header settings-head">
        <h1 className="page-title">{t("settings.title")}</h1>
        <p className="page-subtitle">{t("settings.subtitle")}</p>
      </header>

      <div className="settings-body">
        <div>
          <div className="settings-search">
            <div className="settings-search-wrap">
              <span className="settings-search-icon" aria-hidden="true">🔍</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("settings.search")}
                aria-label={t("settings.search")}
              />
              {query && (
                <button
                  type="button"
                  className="settings-search-clear"
                  onClick={() => setQuery("")}
                  aria-label={t("settings.clear_search")}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {query.trim() ? (
            <div className="lang-section">
              {sectionTitle("settings.all", filtered.length)}
              {renderChips(filtered)}
            </div>
          ) : (
            <>
              {recent.length > 0 && (
                <div className="lang-section">
                  {sectionTitle("settings.recently_used", recent.length)}
                  {renderChips(recent)}
                </div>
              )}
              <div className="lang-section">
                {sectionTitle("settings.suggested", suggested.length)}
                {renderChips(suggested)}
              </div>
              <div className="lang-section">
                {sectionTitle("settings.all", LANGUAGES.length)}
                {renderChips(LANGUAGES)}
              </div>
            </>
          )}
        </div>

        <aside className="lang-preview" aria-label={t("settings.preview")}>
          <div className="lang-preview-card">
            <div className="lang-preview-head">
              <h4>{t("settings.preview")}</h4>
              <div className="lang-preview-current">
                <div>{t("settings.current")}</div>
                <strong>{selectedLang.native}</strong>
              </div>
            </div>
            <div className="lang-preview-body">
              {SAMPLE_KEYS.slice(0, 2).map((key) => (
                <div key={key} className="lang-preview-row">
                  <span className="pv-label">{key.split(".")[1]}</span>
                  <span className={`pv-value ${key.includes("subtitle") ? "subtitle" : ""}`}>
                    {deepGet(BUNDLES[selected], key) || deepGet(en, key)}
                  </span>
                </div>
              ))}
              <div className="lang-preview-nav">
                {SAMPLE_KEYS.slice(2).map((key) => (
                  <span key={key}>{deepGet(BUNDLES[selected], key) || deepGet(en, key)}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="lang-apply-bar">
            <span className="lang-apply-status">
              {changed ? (
                <>
                  {t("settings.will_change_to")}{" "}
                  <strong>
                    {selectedLang.flag} {selectedLang.native}
                  </strong>
                </>
              ) : (
                t("settings.current")
              )}
            </span>
            <button
              type="button"
              className="btn-lang"
              disabled={!changed || applying}
              onClick={applyLanguage}
            >
              {applying ? "…" : t("settings.apply")}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );

  if (isAuthed) {
    return (
      <>
        <Navbar />
        <div className="page-shell">
          <Sidebar />
          <div className="page-content">{content}</div>
        </div>
      </>
    );
  }

  return (
    <div className="settings-page">
      <nav className="settings-topbar">
        <Logo size={36} showWordmark wordmarkSize="md" />
        <div className="settings-topbar-actions">
          <ThemeToggle />
          <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>
            {t("common.back")}
          </button>
        </div>
      </nav>
      {content}
    </div>
  );
}
