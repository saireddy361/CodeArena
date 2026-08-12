import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "../Logo";
import ThemeToggle from "../ThemeToggle";
import LanguageSelector from "../LanguageSelector";

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 88;
  window.scrollTo({ top: y, behavior: "smooth" });
}

export default function LandingNavbar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const links = useMemo(
    () =>     [
      { id: "features", label: t("home2.nav_features") },
      { id: "paths", label: t("home2.nav_paths") },
      { id: "assessments", label: t("home2.nav_assessments") },
      { id: "certificates", label: t("home2.nav_certificates") },
    ],
    [t]
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleNav = (id) => {
    setMenuOpen(false);
    scrollToId(id);
  };

  return (
    <header className={`landing-nav-wrap ${scrolled ? "is-scrolled" : ""}`}>
      <div className="landing-nav">
        <Link to="/" className="landing-nav-brand" aria-label="CodeArena home">
          <Logo size={36} showWordmark wordmarkSize="md" />
        </Link>

        <nav className="landing-nav-links" aria-label="Primary">
          {links.map((l) => (
            <button key={l.id} type="button" className="landing-nav-link" onClick={() => handleNav(l.id)}>
              {l.label}
            </button>
          ))}
          <div className="landing-nav-coming">
            {t("home2.nav_pricing")}
            <span className="landing-nav-soon">{t("home2.pricing_soon")}</span>
          </div>
          <button type="button" className="landing-nav-link" onClick={() => handleNav("about")}>
            {t("home2.nav_about")}
          </button>
          <button type="button" className="landing-nav-link" onClick={() => handleNav("support")}>
            {t("home2.nav_support")}
          </button>
        </nav>

        <div className="landing-nav-actions">
          <div className="landing-nav-tools">
            <LanguageSelector compact />
            <ThemeToggle className="landing-nav-theme" />
          </div>
          <button type="button" className="btn landing-nav-login" onClick={() => navigate("/login")}>
            {t("home2.login")}
          </button>
          <button type="button" className="btn landing-nav-cta" onClick={() => navigate("/register")}>
            {t("home2.get_started")}
          </button>
          <button
            type="button"
            className={`landing-burger ${menuOpen ? "is-open" : ""}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className={`landing-mobile-menu ${menuOpen ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Mobile navigation">
        <div className="landing-mobile-menu-inner">
          <div className="landing-mobile-brand">
            <Logo size={32} showWordmark wordmarkSize="sm" />
          </div>
          {links.map((l) => (
            <button key={l.id} type="button" className="landing-mobile-link" onClick={() => handleNav(l.id)}>
              {l.label}
            </button>
          ))}
          <button type="button" className="landing-mobile-link" onClick={() => handleNav("about")}>
            {t("home2.nav_about")}
          </button>
          <button type="button" className="landing-mobile-link" onClick={() => handleNav("support")}>
            {t("home2.nav_support")}
          </button>
          <div className="landing-mobile-actions">
            <button type="button" className="btn landing-mobile-cta" onClick={() => navigate("/register")}>
              {t("home2.get_started")}
            </button>
            <button type="button" className="btn landing-mobile-login" onClick={() => navigate("/login")}>
              {t("home2.login")}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
