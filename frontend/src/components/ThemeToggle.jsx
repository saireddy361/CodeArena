import { FaSun, FaMoon } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={isDark ? t("comp.theme_switch_light") : t("comp.theme_switch_dark")}
      title={isDark ? t("comp.theme_light") : t("comp.theme_dark")}
    >
      {isDark ? (
        <FaSun size={18} />
      ) : (
        <FaMoon size={18} />
      )}
    </button>
  );
}