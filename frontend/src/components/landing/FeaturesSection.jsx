import { useTranslation } from "react-i18next";
import { SectionHeading, Reveal } from "./SectionHeading";

const ICONS = {
  code: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m8 6-6 6 6 6" /><path d="m16 6 6 6-6 6" /><path d="m13 4-2 16" />
    </svg>
  ),
  assessment: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M8 10h8" /><path d="M8 14h5" /><path d="m8 18 2-1 4 1" />
    </svg>
  ),
  compiler: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3" /><path d="m13 15h4" />
    </svg>
  ),
  certificate: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="9" r="5" /><path d="m9 14-1.5 7 4.5-2.5L16.5 21 15 14" />
    </svg>
  ),
  path: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="12" r="3" /><path d="M6 9v6" /><path d="M9 6h6a3 3 0 0 1 0 6H9" />
    </svg>
  ),
  analytics: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" /><path d="M8 15v-4" /><path d="M13 15V7" /><path d="M18 15V9" />
    </svg>
  ),
  ai: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 12.8 6.4 16 7.2 12.8 8 12 11.4 11.2 8 8 7.2 11.2 6.4z" />
      <path d="M18 13 18.6 15.4 21 16 18.6 16.6 18 19 17.4 16.6 15 16 17.4 15.4z" />
      <path d="M6 12 6.6 14.4 9 15 6.6 15.6 6 18 5.4 15.6 3 15 5.4 14.4z" />
      <rect x="3" y="3" width="18" height="18" rx="4" />
    </svg>
  ),
  support: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M9 5.5a7 7 0 0 1 6 0" />
    </svg>
  ),
};

export default function FeaturesSection() {
  const { t } = useTranslation();
  const features = t("home2.features", { returnObjects: true });
  const list = Array.isArray(features) ? features : [];

  return (
    <section id="features" className="landing-section">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow={t("home2.nav_features")}
          title={t("home2.features_heading")}
          subtitle={t("home2.features_subheading")}
        />
        <div className="landing-features-grid">
          {list.map((f, i) => (
            <Reveal key={f.title} delay={(i % 4) * 0.06}>
              <article className="landing-feature-card">
                <div className="landing-feature-card-icon">{ICONS[f.icon] || ICONS.code}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
