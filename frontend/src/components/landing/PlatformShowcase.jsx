import { useTranslation } from "react-i18next";
import { SectionHeading, Reveal } from "./SectionHeading";

function BrowserFrame({ tab, children }) {
  return (
    <div className={`landing-browser landing-browser-${tab}`}>
      <div className="landing-browser-bar">
        <div className="landing-browser-dots" aria-hidden="true">
          <span /><span /><span />
        </div>
        <div className="landing-browser-address">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span>codearena.dev</span>
        </div>
      </div>
      <div className="landing-browser-body">{children}</div>
    </div>
  );
}

function DashboardMock() {
  return (
    <div className="mock-dashboard">
      <div className="mock-kpis">
        <div className="mock-kpi"><span className="mock-kpi-label">Total XP</span><strong>12,480</strong></div>
        <div className="mock-kpi"><span className="mock-kpi-label">Level</span><strong>18</strong></div>
        <div className="mock-kpi"><span className="mock-kpi-label">Streak</span><strong>42 days</strong></div>
      </div>
      <div className="mock-chart">
        {[35, 55, 42, 68, 50, 78, 62, 88, 70, 95, 80, 100].map((h, i) => (
          <span key={i} style={{ "--h": `${h}%` }} />
        ))}
      </div>
      <div className="mock-row">
        <span className="mock-row-dot ok" />
        <span className="mock-row-bar" />
        <span className="mock-row-pill">Solved</span>
      </div>
      <div className="mock-row">
        <span className="mock-row-dot" />
        <span className="mock-row-bar short" />
        <span className="mock-row-pill">Attempted</span>
      </div>
    </div>
  );
}

function ProblemsMock() {
  return (
    <div className="mock-problems">
      <div className="mock-problem"><span className="mock-problem-id">#120</span><span className="mock-problem-title">Best Time to Buy and Sell Stock</span><span className="mock-diff easy">Easy</span></div>
      <div className="mock-problem"><span className="mock-problem-id">#215</span><span className="mock-problem-title">Kth Largest Element in an Array</span><span className="mock-diff medium">Medium</span></div>
      <div className="mock-problem"><span className="mock-problem-id">#297</span><span className="mock-problem-title">Serialize and Deserialize Binary Tree</span><span className="mock-diff hard">Hard</span></div>
      <div className="mock-problem"><span className="mock-problem-id">#104</span><span className="mock-problem-title">Maximum Depth of Binary Tree</span><span className="mock-diff easy">Easy</span></div>
    </div>
  );
}

function AssessmentMock() {
  return (
    <div className="mock-assessment">
      <div className="mock-assess-head">
        <span>Assessment Arena</span>
        <span className="mock-live"><span className="mock-live-dot" /> LIVE</span>
      </div>
      <div className="mock-leaderboard">
        {[
          ["1", "Aisha K.", 98, 5],
          ["2", "Rahul S.", 92, 5],
          ["3", "Priya M.", 87, 4],
          ["4", "Dev P.", 79, 4],
        ].map(([rank, name, score, bars]) => (
          <div className="mock-leader-row" key={name}>
            <span className="mock-rank">{rank}</span>
            <span className="mock-name">{name}</span>
            <span className="mock-score">{score}%</span>
            <div className="mock-bars">
              {Array.from({ length: bars }).map((_, i) => <span key={i} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CertificatesMock() {
  return (
    <div className="mock-cert-wrap">
      <div className="mock-cert">
        <div className="mock-cert-head">
          <span className="mock-cert-logo">CodeArena</span>
          <span className="mock-cert-seal">✓</span>
        </div>
        <p className="mock-cert-title">Certificate of Completion</p>
        <p className="mock-cert-line" />
        <p className="mock-cert-line short" />
        <div className="mock-cert-foot">
          <span className="mock-qr" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, i) => <span key={i} />)}
          </span>
          <span className="mock-cert-verify">Verified · 2026</span>
        </div>
      </div>
    </div>
  );
}

function AIMock() {
  return (
    <div className="mock-ai">
      <div className="mock-ai-user">How many Java problems have I solved?</div>
      <div className="mock-ai-bot">
        You've solved <strong>14 Java problems</strong> this month — 6 more than last month. Want a targeted practice plan?
      </div>
      <div className="mock-ai-user">Recommend SQL practice.</div>
      <div className="mock-ai-bot">
        Based on your progress, the <strong>SQL skill path</strong> is 86% complete. One milestone to a certificate!
      </div>
    </div>
  );
}

const MOCKS = {
  dashboard: <DashboardMock />,
  problems: <ProblemsMock />,
  assessment: <AssessmentMock />,
  certificates: <CertificatesMock />,
  ai: <AIMock />,
};

export default function PlatformShowcase() {
  const { t } = useTranslation();
  const items = t("home2.showcase", { returnObjects: true });
  const list = Array.isArray(items) ? items : [];

  return (
    <section id="showcase" className="landing-section">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow={t("home2.showcase_heading")}
          title={t("home2.showcase_heading")}
          subtitle={t("home2.showcase_subheading")}
        />
        <div className="landing-showcase">
          {list.map((item, i) => {
            const flip = i % 2 === 1;
            const points = Array.isArray(item.points) ? item.points : [];
            return (
              <div key={item.title} className={`landing-showcase-row ${flip ? "is-flip" : ""}`}>
                <Reveal className="landing-showcase-copy" delay={flip ? 0.1 : 0}>
                  <span className="landing-eyebrow">{item.kicker}</span>
                  <h3>{item.title}</h3>
                  <p className="landing-showcase-desc">{item.desc}</p>
                  <ul className="landing-showcase-points">
                    {points.map((p) => (
                      <li key={p}>
                        <span className="landing-check" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </Reveal>
                <Reveal className="landing-showcase-visual" delay={flip ? 0 : 0.1}>
                  <BrowserFrame tab={item.tab}>{MOCKS[item.tab]}</BrowserFrame>
                  {i === 0 && (
                    <div className="landing-browser-float landing-browser-float-1">
                      <strong>+120 XP</strong>
                      <span>Level up!</span>
                    </div>
                  )}
                  {i === 1 && (
                    <div className="landing-browser-float landing-browser-float-2">
                      <span className="mock-verdict-dot" />
                      <strong>Accepted</strong>
                    </div>
                  )}
                  {i === 3 && (
                    <div className="landing-browser-float landing-browser-float-3">
                      <strong>QR verified</strong>
                      <span>Employer check ✓</span>
                    </div>
                  )}
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
