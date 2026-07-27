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
} from "react-icons/fa";
import "../styles/layout.css";

export default function Sidebar() {
  const role = localStorage.getItem("role");
  const navigate = useNavigate();

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const renderLink = (to, label, icon, end = false) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => (isActive ? "active" : "")}
      title={label}
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );

  return (
    <div className="sidebar" role="navigation" aria-label="Main navigation">
      <div className="logo">
        <h3>Navigate</h3>
        <p>Practice & hire</p>
      </div>

      <div className="menu">
        {role === "USER" && (
          <>
            <div className="nav-group">
              {renderLink("/dashboard", "Dashboard", <FaHome />, true)}
              {renderLink("/problems", "Problems", <FaCode />, true)}
              {renderLink("/sandbox", "Compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "Assessments", <FaBuilding />)}
              {renderLink("/submissions", "Submissions", <FaPaperPlane />)}
              {renderLink("/leaderboard", "Leaderboard", <FaTrophy />)}
            </div>
            <div className="nav-group">
              {renderLink("/profile", "Profile", <FaUser />)}
            </div>
          </>
        )}

        {role === "ADMIN" && (
          <>
            <div className="nav-group">
              {renderLink("/admin", "Admin", <FaHome />, true)}
              {renderLink("/admin/problems", "Problems", <FaCode />)}
              {renderLink("/admin/users", "Users", <FaUsers />)}
              {renderLink("/admin/submissions", "Submissions", <FaClipboardList />)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "Assessments", <FaBuilding />)}
              {renderLink("/sandbox", "Compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/profile", "Profile", <FaUser />)}
            </div>
          </>
        )}

        {!role && (
          <>
            <div className="nav-group">
              {renderLink("/dashboard", "Dashboard", <FaHome />)}
              {renderLink("/problems", "Problems", <FaCode />)}
              {renderLink("/sandbox", "Compiler", <FaTerminal />)}
            </div>
            <div className="nav-group">
              {renderLink("/assessments", "Assessments", <FaBuilding />)}
            </div>
            <div className="nav-group">
              {renderLink("/login", "Login", <FaUser />)}
            </div>
          </>
        )}
      </div>

      <div className="logout">
        <button type="button" onClick={logout} className="logout-btn">
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
