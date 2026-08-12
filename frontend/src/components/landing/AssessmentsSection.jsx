import { useTranslation } from "react-i18next";
import { SectionHeading, Reveal } from "./SectionHeading";

const POINT_ICONS = ["campus", "company", "interview", "shield", "custom", "report"];

const ICONS = {
  campus: <path d="M5 13 3 21h18l-2-8M6 13V7h12v6M12 4v3M8 17a3 3 0 0 0 6 0" />,
  company: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 19v-4h8v4M8 11h.01M16 11h.01" /></>,
  interview: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>,
  custom: <path d="M14 4h6v6M20 4 10 14M17 10v4a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h4" />,
  report: <><path d="M4 20V6a2 2 0 0 1 2-2h8l6 6v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><path d="M14 4v6h6M8 14h6M8 17h4" /></>,
};

function PointIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export default function AssessmentsSection() {
  const { t } = useTranslation();
  const points = t("home2.assess_points", { returnObjects: true });
  const list = Array.isArray(points) ? points : [];

  return (
    <section id="assessments" className="landing-section landing-section-alt">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow={t("home2.nav_assessments")}
          title={t("home2.assess_heading")}
          subtitle={t("home2.assess_subheading")}
        />

        <div className="landing-assess-grid">
          {list.map((p, i) => (
            <Reveal key={p.title} delay={(i % 3) * 0.07}>
              <article className="landing-assess-card">
                <div className="landing-assess-icon"><PointIcon name={POINT_ICONS[i]} /></div>
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="landing-assess-preview" aria-hidden="true">
            <div className="landing-assess-preview-head">
              <div className="landing-assess-preview-live">
                <span className="mock-live-dot" /> Live
              </div>
              <div className="landing-assess-preview-tabs">
                <span className="active">Leaderboard</span>
                <span>Violations</span>
                <span>Winners</span>
              </div>
            </div>
            <div className="landing-assess-preview-board">
              {[
                ["1", "Aisha K.", 98, "Accepted", "ok"],
                ["2", "Rahul S.", 92, "Accepted", "ok"],
                ["3", "Priya M.", 87, "In progress", ""],
                ["4", "Dev P.", 79, "Violation", "warn"],
              ].map(([rank, name, score, status, cls]) => (
                <div className="landing-assess-preview-row" key={name}>
                  <span className="landing-assess-rank">{rank}</span>
                  <span className="landing-assess-name">{name}</span>
                  <span className="landing-assess-score">{score}%</span>
                  <span className={`landing-assess-status ${cls}`}>{status}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
