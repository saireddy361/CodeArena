import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Reveal } from "./SectionHeading";

export default function CTASection() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <section id="about" className="landing-cta-section">
      <div className="landing-section-inner">
        <Reveal>
          <div className="landing-cta">
            <div className="landing-cta-glow" aria-hidden="true" />
            <h2>{t("home2.cta_heading")}</h2>
            <p>{t("home2.cta_subheading")}</p>
            <div className="landing-cta-actions">
              <button type="button" className="btn landing-btn-primary landing-btn-xl" onClick={() => navigate("/register")}>
                {t("home2.cta_primary")}
              </button>
              <button type="button" className="btn landing-btn-ghost landing-btn-xl landing-btn-ghost-dark" onClick={() => navigate("/login")}>
                {t("home2.cta_secondary")}
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
