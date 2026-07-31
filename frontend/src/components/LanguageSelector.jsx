import { useTranslation } from "react-i18next";

const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", label: "Malayalam", native: "മലയാളം" },
];

export default function LanguageSelector({ compact = false }) {
  const { i18n, t } = useTranslation();
  const current = (i18n.language || "en").split("-")[0];

  return (
    <select
      className="form-select language-selector"
      value={current}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      style={{
        width: "auto",
        minWidth: compact ? 100 : 120,
        fontSize: "0.8rem",
        padding: "4px 8px",
        background: "var(--surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-sm)",
        color: "var(--text-primary)",
        cursor: "pointer",
      }}
      aria-label={t("app.language")}
      title={t("app.language")}
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.code} value={lang.code}>
          {lang.native}
        </option>
      ))}
    </select>
  );
}

export { LANGUAGES };
