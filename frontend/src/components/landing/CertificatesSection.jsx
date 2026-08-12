import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SectionHeading, Reveal } from "./SectionHeading";

export default function CertificatesSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const bullets = t("home2.cert_bullets", { returnObjects: true });
  const list = Array.isArray(bullets) ? bullets : [];

  return (
    <section id="certificates" className="landing-section">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow={t("home2.nav_certificates")}
          title={t("home2.cert_heading")}
          subtitle={t("home2.cert_subheading")}
        />

        <div className="landing-cert-layout">
          <Reveal className="landing-cert-copy">
            <h3>{t("home2.cert_heading")}</h3>
            <p className="landing-cert-desc">{t("home2.cert_subheading")}</p>
            <ul className="landing-cert-bullets">
              {list.map((b) => (
                <li key={b}>
                  <span className="landing-check" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  </span>
                  {b}
                </li>
              ))}
            </ul>
            <button type="button" className="btn landing-btn-primary landing-btn-lg" onClick={() => navigate("/register")}>
              {t("home2.cert_cta")}
            </button>
          </Reveal>

          <Reveal className="landing-cert-visual" delay={0.1}>
            <div className="landing-cert-card" aria-hidden="true">
              <div className="landing-cert-card-top">
                <span className="landing-cert-card-brand">
                  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                    <rect width="48" height="48" rx="13" fill="url(#certgrad)" />
                    <path d="M19.5 15.5 12 24l7.5 8.5M28.5 15.5 36 24l-7.5 8.5" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M26.2 17.5 21.8 30.5" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
                    <defs>
                      <linearGradient id="certgrad" x1="6" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#D97706" /><stop offset="0.5" stopColor="#F59E0B" /><stop offset="1" stopColor="#B45309" />
                      </linearGradient>
                    </defs>
                  </svg>
                  CodeArena
                </span>
                <span className="landing-cert-card-seal">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
              </div>

              <p className="landing-cert-card-kicker">Certificate of Completion</p>
              <p className="landing-cert-card-name">Your Name Here</p>
              <p className="landing-cert-card-path">Data Structures & Algorithms · Java</p>

              <div className="landing-cert-card-line" />

              <div className="landing-cert-card-foot">
                <div className="landing-qr" aria-hidden="true">
                  {Array.from({ length: 9 }).map((_, i) => <span key={i} />)}
                </div>
                <div className="landing-cert-card-meta">
                  <span>ID: CA-2026-8F3K</span>
                  <span>Issued: Aug 2026</span>
                  <span className="landing-cert-card-verified">✓ Verified</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
