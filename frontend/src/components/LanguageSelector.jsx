import { useTranslation } from "react-i18next";
import { FaGlobe } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "../styles/layout.css";

const LANGUAGES = [
  { code: "en", label: "English", native: "English", flag: "🇬🇧", country: "United Kingdom", region: "europe" },
  { code: "hi", label: "Hindi", native: "हिन्दी", flag: "🇮🇳", country: "India", region: "india" },
  { code: "te", label: "Telugu", native: "తెలుగు", flag: "🇮🇳", country: "Andhra Pradesh", region: "india" },
  { code: "ta", label: "Tamil", native: "தமிழ்", flag: "🇮🇳", country: "Tamil Nadu", region: "india" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ", flag: "🇮🇳", country: "Karnataka", region: "india" },
  { code: "ml", label: "Malayalam", native: "മലയാളം", flag: "🇮🇳", country: "Kerala", region: "india" },
  { code: "mr", label: "Marathi", native: "मराठी", flag: "🇮🇳", country: "Maharashtra", region: "india" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી", flag: "🇮🇳", country: "Gujarat", region: "india" },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", flag: "🇮🇳", country: "Punjab", region: "india" },
  { code: "bn", label: "Bengali", native: "বাংলা", flag: "🇧🇩", country: "West Bengal", region: "india" },
  { code: "fr", label: "French", native: "Français", flag: "🇫🇷", country: "France", region: "europe" },
  { code: "es", label: "Spanish", native: "Español", flag: "🇪🇸", country: "Spain", region: "europe" },
  { code: "de", label: "German", native: "Deutsch", flag: "🇩🇪", country: "Germany", region: "europe" },
  { code: "it", label: "Italian", native: "Italiano", flag: "🇮🇹", country: "Italy", region: "europe" },
  { code: "pt", label: "Portuguese", native: "Português", flag: "🇵🇹", country: "Portugal", region: "europe" },
  { code: "ru", label: "Russian", native: "Русский", flag: "🇷🇺", country: "Russia", region: "europe" },
  { code: "ja", label: "Japanese", native: "日本語", flag: "🇯🇵", country: "Japan", region: "east-asia" },
  { code: "zh", label: "Chinese", native: "简体中文", flag: "🇨🇳", country: "China", region: "east-asia" },
  { code: "ko", label: "Korean", native: "한국어", flag: "🇰🇷", country: "South Korea", region: "east-asia" },
];

export default function LanguageSelector({ compact = false }) {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const current = (i18n.language || "en").split("-")[0];
  const active = LANGUAGES.find((l) => l.code === current) || LANGUAGES[0];

  return (
    <button
      type="button"
      className="language-selector-btn"
      onClick={() => navigate("/settings/language")}
      aria-label={t("app.language")}
      title={t("app.language")}
    >
      <FaGlobe aria-hidden="true" />
      <span>{compact ? active.flag : `${active.flag} ${active.label}`}</span>
    </button>
  );
}

export { LANGUAGES };