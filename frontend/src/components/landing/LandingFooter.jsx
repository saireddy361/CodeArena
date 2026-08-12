import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "../Logo";

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 88;
  window.scrollTo({ top: y, behavior: "smooth" });
}

export default function LandingFooter() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const year = new Date().getFullYear();

  const handleNav = (id) => scrollToId(id);

  return (
    <footer className="landing-footer" id="support">
      <div className="landing-section-inner landing-footer-inner">
        <div className="landing-footer-grid">
          <div className="landing-footer-brand">
            <Logo size={34} showWordmark wordmarkSize="md" />
            <p className="landing-footer-tag">{t("home2.footer_tagline")}</p>
            <p className="landing-footer-desc">{t("home2.footer_desc")}</p>
            <div className="landing-footer-social">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.28 2.75 1.05a9.36 9.36 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.25 10.25 0 0 0 22 12.25C22 6.58 17.52 2 12 2z" /></svg>
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.24 8.31h4.52V23H.24V8.31zM8.34 8.31h4.33v2h.06c.6-1.14 2.08-2.34 4.28-2.34 4.58 0 5.42 3.01 5.42 6.93V23h-4.52v-7.27c0-1.73-.03-3.96-2.41-3.96-2.42 0-2.79 1.89-2.79 3.84V23H8.34V8.31z" /></svg>
              </a>
            </div>
          </div>

          <nav className="landing-footer-col" aria-label="Product">
            <h4>{t("home2.footer_product")}</h4>
            <button type="button" onClick={() => handleNav("features")}>{t("home2.footer_features")}</button>
            <button type="button" onClick={() => handleNav("assessments")}>{t("home2.footer_assessments")}</button>
            <button type="button" onClick={() => handleNav("certificates")}>{t("home2.footer_certificates")}</button>
            <button type="button" onClick={() => navigate("/login")}>{t("home2.footer_pricing")}</button>
          </nav>

          <nav className="landing-footer-col" aria-label="Platform">
            <h4>{t("home2.footer_company")}</h4>
            <button type="button" onClick={() => navigate("/problems")}>{t("home2.footer_problems")}</button>
            <button type="button" onClick={() => navigate("/sandbox")}>{t("home2.footer_compiler")}</button>
            <button type="button" onClick={() => navigate("/leaderboard")}>{t("home2.footer_leaderboard")}</button>
            <button type="button" onClick={() => navigate("/support")}>{t("home2.footer_support")}</button>
          </nav>

          <nav className="landing-footer-col" aria-label="Resources">
            <h4>{t("home2.footer_resources")}</h4>
            <button type="button" onClick={() => handleNav("about")}>{t("home2.footer_about")}</button>
            <button type="button" onClick={() => navigate("/forgot-password")}>{t("home2.footer_forgot_pw")}</button>
            <button type="button" onClick={() => navigate("/login")}>{t("home2.footer_terms")}</button>
            <button type="button" onClick={() => navigate("/login")}>{t("home2.footer_privacy")}</button>
          </nav>
        </div>

        <div className="landing-footer-bottom">
          <p>© {year} CodeArena. {t("home2.footer_rights")}</p>
          <p className="landing-footer-powered">Powered by Judge0 · AI review ready</p>
        </div>
      </div>
    </footer>
  );
}
