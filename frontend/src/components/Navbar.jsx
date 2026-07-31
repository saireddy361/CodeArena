import { useTranslation } from "react-i18next";
import { FaUser } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import LanguageSelector from "./LanguageSelector";
import Logo from "./Logo";
import "../styles/layout.css";

export default function Navbar() {
  const { t } = useTranslation();
  const name =
    localStorage.getItem("fullName") ||
    localStorage.getItem("name") ||
    t("nav.user");
  const role = localStorage.getItem("role") || "USER";
  const navigate = useNavigate();

  const goHome = () => {
    if (role === "ADMIN") navigate("/admin");
    else navigate("/dashboard");
  };

  const roleLabel = role === "ADMIN" ? t("nav.role_admin") : t("nav.role_user");

  return (
    <nav className="top-nav">
      <div
        className="top-nav-brand"
        onClick={goHome}
        role="link"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && goHome()}
      >
        <Logo size={38} showWordmark wordmarkSize="md" />
      </div>

      <div className="top-nav-actions">
        <LanguageSelector />
        <ThemeToggle />
        <div className="top-nav-user" onClick={() => navigate("/profile")}>
          <div className="top-nav-avatar">
            <FaUser />
          </div>
          <div className="text-end">
            <h6>{name}</h6>
            <div className="role-tag">{roleLabel}</div>
          </div>
        </div>
      </div>
    </nav>
  );
}
