import { useTranslation } from "react-i18next";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaHome,
  FaCode,
  FaPaperPlane,
  FaTrophy,
  FaUser,
  FaUsers,
  FaClipboardList,
  FaSignOutAlt,
  FaTerminal,
  FaBuilding,
  FaCertificate,
  FaChartBar,
  FaImage,
} from "react-icons/fa";
import "../styles/layout.css";

export default function Sidebar() {
  const { t } = useTranslation();
  const role = localStorage.getItem("role");
  const navigate = useNavigate();

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const renderLink = (to, labelKey, icon, end = false) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => (isActive ? "active" : "")}
      title={t(labelKey)}
    >
      {icon}
      <span>{t(labelKey)}</span>
    </NavLink>
  );

  return (
    <div className="sidebar" role="navigation" aria-label={t("app.name")}>
      <div className="logo">
        <h3>{t("app.name")}</h3>
        <p>{t("app.tagline")}</p>
      </div>

      <div className="menu">
        {role === "USER" && (
          <>
            <div className="nav-group">
              {renderLink("/dashboard", "nav.dashboard", <FaHome />, true)}
              {renderLink("/problems", "nav.problems", <FaCode />, true)}
              {renderLink("/sandbox", "nav.compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "nav.assessments", <FaBuilding />)}
              {renderLink("/submissions", "nav.submissions", <FaPaperPlane />)}
              {renderLink("/leaderboard", "nav.leaderboard", <FaTrophy />)}
            </div>
            <div className="nav-group">
              {renderLink("/profile", "nav.profile", <FaUser />)}
            </div>
          </>
        )}

        {role === "ADMIN" && (
          <>
            <div className="nav-group">
              {renderLink("/admin", "nav.admin", <FaHome />, true)}
              {renderLink("/admin/problems", "nav.problems", <FaCode />)}
              {renderLink("/admin/users", "nav.users", <FaUsers />)}
              {renderLink("/admin/submissions", "nav.submissions", <FaClipboardList />)}
              {renderLink("/admin/certifications", "nav.certifications", <FaCertificate />, true)}
              {renderLink("/admin/certifications/analytics", "nav.analytics", <FaChartBar />)}
              {renderLink("/admin/certificates/assets", "nav.assets", <FaImage />, true)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "nav.assessments", <FaBuilding />)}
              {renderLink("/sandbox", "nav.compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/profile", "nav.profile", <FaUser />)}
            </div>
          </>
        )}

        {!role && (
          <>
            <div className="nav-group">
              {renderLink("/dashboard", "nav.dashboard", <FaHome />)}
              {renderLink("/problems", "nav.problems", <FaCode />)}
              {renderLink("/sandbox", "nav.compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "nav.assessments", <FaBuilding />)}
            </div>
            <div className="nav-group">
              {renderLink("/login", "nav.login", <FaUser />)}
            </div>
          </>
        )}
      </div>

      <div className="logout">
        <button type="button" onClick={logout} className="logout-btn">
          <FaSignOutAlt />
          <span>{t("nav.logout")}</span>
        </button>
      </div>
    </div>
  );
}
