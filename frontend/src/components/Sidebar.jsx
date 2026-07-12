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
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );

  return (
    <div className="sidebar">
      <div className="logo">
        <h3>Navigate</h3>
        <p>Admin & practice</p>
      </div>

      <div className="menu">
        {role === "USER" && (
          <>
            {renderLink("/dashboard", "Dashboard", <FaHome />, true)}
            {renderLink("/problems", "Problems", <FaCode />, true)}
            {renderLink("/submissions", "My Submissions", <FaPaperPlane />)}
            {renderLink("/leaderboard", "Leaderboard", <FaTrophy />)}
            {renderLink("/profile", "Profile", <FaUser />)}
          </>
        )}

        {role === "ADMIN" && (
          <>
            {renderLink("/admin", "Admin Dashboard", <FaHome />, true)}
            {renderLink("/admin/problems", "Manage Problems", <FaCode />)}
            {renderLink("/admin/users", "Manage Users", <FaUsers />)}
            {renderLink("/admin/submissions", "Manage Submissions", <FaClipboardList />)}
            {renderLink("/leaderboard", "Leaderboard", <FaTrophy />)}
            {renderLink("/profile", "Profile", <FaUser />)}
          </>
        )}

        {!role && (
          <>
            {renderLink("/dashboard", "Dashboard", <FaHome />)}
            {renderLink("/problems", "Problems", <FaCode />)}
            {renderLink("/login", "Login", <FaUser />)}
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
