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
  FaHeadset,
  FaLifeRing,
  FaBars,
  FaCalendarAlt,
} from "react-icons/fa";
import "../styles/layout.css";

export default function Sidebar() {
  const { t } = useTranslation();
  const role = localStorage.getItem("role");
  const navigate = useNavigate();

  const toggleCollapse = () => {
    if (window.innerWidth > 900) {
      document.body.classList.toggle("sidebar-collapsed");
      const collapsed = document.body.classList.contains("sidebar-collapsed");
      localStorage.setItem("ca:sidebar-collapsed", collapsed);
    }
  };

  const logout = () => {
    const lang = localStorage.getItem("i18nextLng");
    const collapsed = localStorage.getItem("ca:sidebar-collapsed");
    localStorage.clear();
    if (lang) localStorage.setItem("i18nextLng", lang);
    if (collapsed) localStorage.setItem("ca:sidebar-collapsed", collapsed);
    navigate("/login", { replace: true });
  };

  // Close the mobile drawer whenever a nav link is used — the Navbar listens
  // for this event so its state stays in sync with the drawer.
  const closeSidebar = () => {
    window.dispatchEvent(new CustomEvent("ca:sidebar-close"));
  };

  const renderLink = (to, labelKey, icon, end = false) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => (isActive ? "active" : "")}
      title={t(labelKey)}
      onClick={closeSidebar}
    >
      {icon}
      <span>{t(labelKey)}</span>
    </NavLink>
  );

  return (
    <div id="app-sidebar" className="sidebar" role="navigation" aria-label={t("app.name")}>
      <div className="sidebar-header">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={toggleCollapse}
          aria-label={t("nav.toggle")}
          aria-controls="app-sidebar"
        >
          <FaBars />
        </button>
        <div className="logo">
          <h3>{t("app.name")}</h3>
          <p>{t("app.tagline")}</p>
        </div>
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
              {renderLink("/calendar", "nav.calendar", <FaCalendarAlt />)}
              {renderLink("/support", "nav.support", <FaLifeRing />)}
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
              {renderLink("/admin/support", "nav.adminSupport", <FaHeadset />)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "nav.assessments", <FaBuilding />)}
              {renderLink("/sandbox", "nav.compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/profile", "nav.profile", <FaUser />)}
              {renderLink("/calendar", "nav.calendar", <FaCalendarAlt />)}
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
        <button type="button" onClick={() => { logout(); closeSidebar(); }} className="logout-btn">
          <FaSignOutAlt />
          <span>{t("nav.logout")}</span>
        </button>
      </div>
    </div>
  );
}
