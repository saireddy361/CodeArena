import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaBars, FaUser } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import LanguageSelector from "./LanguageSelector";
import NotificationBell from "./NotificationBell";
import Logo from "./Logo";
import "../styles/layout.css";

export default function Navbar() {
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const name =
    localStorage.getItem("fullName") ||
    localStorage.getItem("name") ||
    t("nav.user");
  const role = localStorage.getItem("role") || "USER";
  const avatarUrl = localStorage.getItem("avatarUrl") || "";
  const navigate = useNavigate();

  const goHome = () => {
    if (role === "ADMIN") navigate("/admin");
    else navigate("/dashboard");
  };

  const roleLabel = role === "ADMIN" ? t("nav.role_admin") : t("nav.role_user");

  // Restore sidebar-collapsed state from localStorage on mount
  useEffect(() => {
    if (localStorage.getItem("ca:sidebar-collapsed") === "true") {
      document.body.classList.add("sidebar-collapsed");
    }
  }, []);

  const toggleSidebar = () => {
    if (window.innerWidth > 900) {
      // Desktop: toggle collapsed icon-only mode
      document.body.classList.toggle("sidebar-collapsed");
      const collapsed = document.body.classList.contains("sidebar-collapsed");
      localStorage.setItem("ca:sidebar-collapsed", collapsed);
    } else {
      // Mobile: toggle drawer
      setSidebarOpen((v) => !v);
    }
  };

  // Mirror the drawer state onto <body> so the sidebar CSS can react, and
  // reset it whenever a fresh Navbar mounts (route change) or the viewport
  // grows back to desktop width. Also manage focus for keyboard users:
  // move it into the drawer when it opens and return it to the toggle on close.
  const navToggleRef = useRef(null);

  useEffect(() => {
    document.body.classList.toggle("sidebar-open", sidebarOpen);
    if (sidebarOpen) {
      const firstLink = document.querySelector(".sidebar .menu a");
      if (firstLink) firstLink.focus();
    } else if (navToggleRef.current && !navToggleRef.current.hidden) {
      // Return focus to the toggle on close — but never on initial mount,
      // where the button may already be visible and would steal focus.
      navToggleRef.current.focus();
    }
    return () => {
      document.body.classList.remove("sidebar-open");
    };
  }, [sidebarOpen]);

  const [hasSidebar, setHasSidebar] = useState(false);

  // useLayoutEffect so the toggle visibility resolves before first paint —
  // avoids a one-frame flash where the hamburger pops in and shifts the nav.
  useLayoutEffect(() => {
    // Pages like VerifyCertificate have a Navbar but no Sidebar — hide the toggle.
    setHasSidebar(!!document.querySelector(".sidebar"));
  }, []);

  useEffect(() => {
    // Reset any leftover drawer state from a previous page.
    document.body.classList.remove("sidebar-open");

    const onKey = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setSidebarOpen(false);
    };
    const onDocClick = (e) => {
      if (e.target.closest(".sidebar") || e.target.closest(".nav-toggle")) return;
      setSidebarOpen(false);
    };
    // Sidebar links dispatch this event when the drawer should close.
    const onSidebarClose = () => setSidebarOpen(false);

    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("ca:sidebar-close", onSidebarClose);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("ca:sidebar-close", onSidebarClose);
    };
  }, []);

  return (
    <nav className="top-nav">
      <div className="top-nav-left">
        <button
          ref={navToggleRef}
          type="button"
          className="nav-toggle"
          hidden={!hasSidebar}
          onClick={toggleSidebar}
          aria-label={t("nav.toggle")}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
        >
          <FaBars />
        </button>

        <div
          className="top-nav-brand"
          onClick={goHome}
          role="link"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && goHome()}
        >
          <Logo size={38} showWordmark wordmarkSize="md" />
        </div>
      </div>

      <div className="top-nav-actions">
        <LanguageSelector />
        <NotificationBell />
        <ThemeToggle />
        <div className="top-nav-user" onClick={() => navigate("/profile")}>
          <div className="top-nav-avatar">
            <FaUser />
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt=""
                className="top-nav-avatar-img"
                onError={(e) => { e.target.style.display = "none"; }}
              />
            )}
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
