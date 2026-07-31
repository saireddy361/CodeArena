import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import LanguageSelector from "../components/LanguageSelector";
import "../styles/landing.css";
import "../styles/theme.css";

// Inline SVG icons (Lucide/Heroicons style - 24x24, stroke-width 2)
const ICONS = {
  shield: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
  bolt: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  dashboard: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  shieldCheck: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
  clock: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  building: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M6 17h12" />
      <path d="M6 11h12" />
    </svg>
  ),
};



// Code lines for the editor showcase
const CODE_LINES = [
  { num: 1, indent: 0, tokens: [{ type: "keyword", text: "public" }, { type: "plain", text: " " }, { type: "keyword", text: "class" }, { type: "plain", text: " " }, { type: "class", text: "Solution" }, { type: "plain", text: " {" }] },
  { num: 2, indent: 1, tokens: [{ type: "keyword", text: "public" }, { type: "plain", text: " " }, { type: "keyword", text: "int" }, { type: "plain", text: " " }, { type: "function", text: "maxProfit" }, { type: "plain", text: "(" }, { type: "keyword", text: "int" }, { type: "plain", text: "[] " }, { type: "variable", text: "prices" }, { type: "plain", text: ") {" }] },
  { num: 3, indent: 2, tokens: [{ type: "keyword", text: "int" }, { type: "plain", text: " " }, { type: "variable", text: "minPrice" }, { type: "plain", text: " = " }, { type: "class", text: "Integer" }, { type: "plain", text: "." }, { type: "constant", text: "MAX_VALUE" }, { type: "plain", text: ";" }] },
  { num: 4, indent: 2, tokens: [{ type: "keyword", text: "int" }, { type: "plain", text: " " }, { type: "variable", text: "maxProfit" }, { type: "plain", text: " = 0;" }] },
  { num: 5, indent: 1, tokens: [] },
  { num: 6, indent: 2, tokens: [{ type: "keyword", text: "for" }, { type: "plain", text: " (" }, { type: "keyword", text: "int" }, { type: "plain", text: " " }, { type: "variable", text: "price" }, { type: "plain", text: " : " }, { type: "variable", text: "prices" }, { type: "plain", text: ") {" }] },
  { num: 7, indent: 3, tokens: [{ type: "variable", text: "minPrice" }, { type: "plain", text: " = " }, { type: "class", text: "Math" }, { type: "plain", text: "." }, { type: "function", text: "min" }, { type: "plain", text: "(" }, { type: "variable", text: "minPrice" }, { type: "plain", text: ", " }, { type: "variable", text: "price" }, { type: "plain", text: ");" }] },
  { num: 8, indent: 3, tokens: [{ type: "variable", text: "maxProfit" }, { type: "plain", text: " = " }, { type: "class", text: "Math" }, { type: "plain", text: "." }, { type: "function", text: "max" }, { type: "plain", text: "(" }, { type: "variable", text: "maxProfit" }, { type: "plain", text: ", " }, { type: "variable", text: "price" }, { type: "plain", text: " - " }, { type: "variable", text: "minPrice" }, { type: "plain", text: ");" }] },
  { num: 9, indent: 2, tokens: [{ type: "plain", text: "}" }] },
  { num: 10, indent: 1, tokens: [] },
  { num: 11, indent: 2, tokens: [{ type: "keyword", text: "return" }, { type: "plain", text: " " }, { type: "variable", text: "maxProfit" }, { type: "plain", text: ";" }] },
  { num: 12, indent: 1, tokens: [{ type: "plain", text: "}" }] },
  { num: 13, indent: 0, tokens: [{ type: "plain", text: "}" }] },
];

export default function Landing() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [authOpen, setAuthOpen] = useState(false);

  const FEATURES = [
    { title: t("home.feature_secure_title"), desc: t("home.feature_secure_desc"), icon: ICONS.shield },
    { title: t("home.feature_judge_title"), desc: t("home.feature_judge_desc"), icon: ICONS.bolt },
    { title: t("home.feature_dashboard_title"), desc: t("home.feature_dashboard_desc"), icon: ICONS.dashboard },
    { title: t("home.feature_anti_cheat_title"), desc: t("home.feature_anti_cheat_desc"), icon: ICONS.shieldCheck },
    { title: t("home.feature_timers_title"), desc: t("home.feature_timers_desc"), icon: ICONS.clock },
    { title: t("home.feature_branding_title"), desc: t("home.feature_branding_desc"), icon: ICONS.building },
  ];

  const ORGS = [
    { name: t("home.org_campus"), desc: t("home.org_campus_desc") },
    { name: t("home.org_hiring"), desc: t("home.org_hiring_desc") },
    { name: t("home.org_internal"), desc: t("home.org_internal_desc") },
    { name: t("home.org_skill"), desc: t("home.org_skill_desc") },
  ];

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const role = localStorage.getItem("role");
    navigate(role === "ADMIN" ? "/admin" : "/dashboard", { replace: true });
  }, [navigate]);

  // Mouse tracking for parallax
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({
        x: Math.max(0, Math.min(1, e.clientX / window.innerWidth)),
        y: Math.max(0, Math.min(1, e.clientY / window.innerHeight)),
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleAuthClick = (path) => {
    setAuthOpen(true);
    setTimeout(() => navigate(path), 150);
  };

  return (
    <div className={`landing-shell ${authOpen ? 'auth-open' : ''}`} style={{ "--mouse-x": mousePos.x * 100, "--mouse-y": mousePos.y * 100 }}>
      {/* Animated Background Layer */}
      <div className="landing-bg-layer">
        <div className="mesh-gradient">
          <div className="blob blob-1"></div>
          <div className="blob blob-2"></div>
          <div className="blob blob-3"></div>
        </div>
        <div className="grid-pattern"></div>
        <div className="particles">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="particle" style={{ "--i": i, "--duration": `${8 + (i % 5) * 2}s` }} />
          ))}
        </div>
      </div>

      {/* Auth Transition Backdrop */}
      {authOpen && (
        <div
          className="landing-auth-backdrop"
          onClick={() => setAuthOpen(false)}
          style={{ animation: 'fade-in 0.3s var(--ease-out) forwards' }}
        />
      )}

      <div className="landing-main">
        <div className="landing">
          <header className="landing-nav">
            <Link to="/" className="landing-nav-brand" aria-label="CodeArena home">
              <Logo size={36} showWordmark wordmarkSize="md" />
            </Link>
            <nav className="landing-nav-links" aria-label="Primary">
              <a href="#features">{t("home.nav_features")}</a>
              <a href="#organizations">{t("home.nav_organizations")}</a>
              <a href="#assessments">{t("nav.assessments")}</a>
              <a href="#leaderboard">{t("nav.leaderboard")}</a>
              <a href="#about">{t("home.nav_about")}</a>
            </nav>
            <div className="landing-nav-actions">
              <LanguageSelector />
              <ThemeToggle />
              <Link to="/login" className="btn btn-secondary btn-sm landing-nav-login" onClick={(e) => handleAuthClick("/login")}>
                {t("nav.login")}
              </Link>
              <Link to="/register" className="btn btn-primary landing-nav-cta" onClick={(e) => handleAuthClick("/register")}>
                {t("home.get_started")}
              </Link>
            </div>
          </header>

          <section className="landing-hero">
            <div className="landing-hero-copy">
              <span className="landing-badge">{t("home.hero_badge")}</span>
              <h1>
                <span className="hero-line" style={{ "--line-index": 1 }}>{t("home.hero_line_1")}</span>
                <span className="hero-line" style={{ "--line-index": 2 }}>{t("home.hero_line_2")}</span>
                <span className="hero-line" style={{ "--line-index": 3 }}>
                  <span className="landing-gradient-text">{t("home.hero_line_3")}</span>
                </span>
              </h1>
              <p className="landing-hero-lead">{t("home.hero_desc")}</p>
              <div className="landing-hero-cta">
                <Link to="/register" className="btn btn-primary btn-xl landing-cta-primary" onClick={(e) => handleAuthClick("/register")}>
                  {t("home.get_started")}
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg" onClick={(e) => handleAuthClick("/login")}>
                  {t("nav.login")}
                </Link>
                <Link to="/assessments/join" className="btn btn-ghost" onClick={(e) => handleAuthClick("/assessments/join")}>
                  {t("home.join_assessment")}
                </Link>
              </div>
              <div className="landing-hero-stats">
                <div className="landing-stat">
                  <strong>1,200+</strong>
                  <span>{t("home.stat_problems")}</span>
                </div>
                <div className="landing-stat">
                  <strong>12</strong>
                  <span>{t("home.stat_languages")}</span>
                </div>
                <div className="landing-stat">
                  <strong>94%</strong>
                  <span>{t("home.stat_accept_rate")}</span>
                </div>
                <div className="landing-stat">
                  <strong>Judge0</strong>
                  <span>{t("home.stat_judge0")}</span>
                </div>
              </div>
              <ul className="landing-hero-meta">
                <li>{t("home.guests_welcome")}</li>
                <li>{t("home.personal_timers")}</li>
                <li>{t("home.ai_review")}</li>
              </ul>
            </div>

            <div className="landing-hero-visual" aria-hidden="true">
              <div className="landing-hero-stage">
                <div className="code-editor-showcase">
                  <div className="editor-header">
                    <div className="editor-dots">
                      <span /><span /><span />
                    </div>
                    <div className="editor-tabs">
                      <span className="tab active">Solution.java</span>
                      <span className="tab">TestCases.java</span>
                    </div>
                    <div className="editor-actions">
                      <button type="button" className="editor-btn run-btn" tabIndex={-1}>▶ Run</button>
                      <button type="button" className="editor-btn submit-btn" tabIndex={-1}>✓ Submit</button>
                    </div>
                  </div>

                  <div className="editor-content">
                    <div className="line-numbers">
                      {CODE_LINES.map((line) => (
                        <span key={line.num} className={line.num === 8 ? "current" : ""}>{line.num}</span>
                      ))}
                    </div>
                    <div className="code-lines">
                      {CODE_LINES.map((line) => (
                        <div key={line.num} className={`code-line ${line.num === 8 ? "highlight" : ""}`}>
                          <span className="indent">{" ".repeat(line.indent * 2)}</span>
                          {line.tokens.map((token, ti) => (
                            <span key={ti} className={`token token-${token.type}`}>{token.text}</span>
                          ))}
                          {line.num === 8 && <span className="cursor" />}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="editor-terminal">
                    <div className="terminal-header">
                      <span>Terminal</span>
                      <span className="terminal-status">Build Successful</span>
                    </div>
                    <div className="terminal-content">
                      <div className="terminal-line"><span className="prompt">$</span> java Solution</div>
                      <div className="terminal-line success">Accepted · 42/42 tests</div>
                      <div className="terminal-line info">Runtime 35 ms · Memory 14.2 MB</div>
                    </div>
                  </div>

                  <div className="editor-status">
                    <div className="status-left">
                      <span className="badge accepted">Accepted</span>
                      <span className="divider" />
                      <span className="stat"><strong>35 ms</strong></span>
                      <span className="divider" />
                      <span className="stat"><strong>14.2 MB</strong></span>
                    </div>
                    <div className="status-right">
                      <span className="session-timer">⏱ 42:17</span>
                    </div>
                  </div>
                </div>

                <div className="landing-float-stack">
                  <div className="landing-float-card landing-float-accepted">
                    <span className="landing-float-badge">Accepted</span>
                    <p>Best Time to Buy and Sell Stock</p>
                    <small>Beats 98.4% · O(n) time</small>
                  </div>
                  <div className="landing-float-card landing-float-ai">
                    <span className="landing-float-kicker">AI Review</span>
                    <p>Clean one-pass solution. Consider edge cases for empty arrays.</p>
                    <div className="landing-float-score">Score 9.2 / 10</div>
                  </div>
                  <div className="landing-float-card landing-float-practice">
                    <span className="landing-float-kicker">Practice Problems</span>
                    <p><strong>1,284</strong> solved</p>
                    <small>94% success rate · 12 languages</small>
                  </div>
                  <div className="landing-float-card landing-float-judge">
                    <span className="landing-float-dot" />
                    <div>
                      <strong>Judge0</strong>
                      <small>All systems operational</small>
                    </div>
                  </div>
                  <div className="landing-float-card landing-float-assess">
                    <span className="landing-float-kicker">Assessments</span>
                    <p>Invitation-only hiring tests</p>
                    <small>Live host monitoring</small>
                  </div>
                  <div className="landing-float-card landing-float-metrics">
                    <span className="landing-float-kicker">Runtime · Memory</span>
                    <p><strong>35 ms</strong> · <strong>14.2 MB</strong></p>
                    <small>Success rate 94%</small>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="features" className="landing-section">
            <div className="landing-section-head">
              <h2>{t("home.features_heading")}</h2>
              <p>{t("home.features_desc")}</p>
            </div>
            <div className="landing-feature-grid">
              {FEATURES.map((f) => (
                <article key={f.title} className="landing-feature-card card card-interactive">
                  <span className="landing-feature-icon" aria-hidden>{f.icon}</span>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </article>
              ))}
            </div>
          </section>

          <section id="organizations" className="landing-section landing-section-alt">
            <div className="landing-section-head">
              <h2>{t("home.orgs_heading")}</h2>
              <p>{t("home.orgs_desc")}</p>
            </div>
            <div className="landing-feature-grid landing-feature-grid-4">
              {ORGS.map((o) => (
                <article key={o.name} className="landing-feature-card card card-interactive">
                  <h3>{o.name}</h3>
                  <p>{o.desc}</p>
                </article>
              ))}
            </div>
            <div className="landing-hero-cta landing-section-cta">
              <Link to="/register" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/register")}>
                {t("home.create_org_assessment")}
              </Link>
            </div>
          </section>

          <section id="assessments" className="landing-section">
            <div className="landing-section-head">
              <h2>{t("home.assess_heading")}</h2>
              <p>{t("home.assess_desc")}</p>
            </div>
            <div className="landing-feature-grid">
              <article className="landing-feature-card card card-interactive">
                <h3>{t("home.assess_practice_title")}</h3>
                <p>{t("home.assess_practice_desc")}</p>
              </article>
              <article className="landing-feature-card card card-interactive">
                <h3>{t("home.assess_module_title")}</h3>
                <p>{t("home.assess_module_desc")}</p>
              </article>
              <article className="landing-feature-card card card-interactive">
                <h3>{t("home.assess_dashboard_title")}</h3>
                <p>{t("home.assess_dashboard_desc")}</p>
              </article>
            </div>
            <div className="landing-hero-cta landing-section-cta">
              <Link to="/assessments" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/assessments")}>
                {t("home.assess_arena")}
              </Link>
            </div>
          </section>

          <section id="leaderboard" className="landing-section landing-section-alt">
            <div className="landing-section-head">
              <h2>{t("home.leaderboard_heading")}</h2>
              <p>{t("home.leaderboard_desc")}</p>
            </div>
            <div className="landing-hero-cta" style={{ justifyContent: "center" }}>
              <Link to="/leaderboard" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/leaderboard")}>
                {t("home.view_leaderboard")}
              </Link>
            </div>
          </section>

          <section id="about" className="landing-section">
            <div className="landing-section-head">
              <h2>{t("home.about_heading")}</h2>
              <p>{t("home.about_desc")}</p>
            </div>
          </section>

          <section className="landing-cta">
            <div className="landing-cta-inner">
              <h2>{t("home.cta_heading")}</h2>
              <p>{t("home.cta_desc")}</p>
              <div className="landing-hero-cta">
                <Link to="/register" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/register")}>
                  {t("home.get_started")}
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg" onClick={(e) => handleAuthClick("/login")}>
                  {t("nav.login")}
                </Link>
              </div>
            </div>
          </section>

          <footer className="landing-footer">
            <div className="landing-footer-grid">
              <div className="landing-footer-brand-col">
                <Logo size={28} showWordmark wordmarkSize="sm" />
                <p>{t("home.footer_desc")}</p>
                <span className="landing-footer-tag">{t("home.footer_tag")}</span>
              </div>
              <div className="footer-column">
                <h4>{t("home.footer_product_heading")}</h4>
                <a href="#features">{t("home.nav_features")}</a>
                <a href="#assessments">{t("nav.assessments")}</a>
                <a href="#leaderboard">{t("nav.leaderboard")}</a>
                <Link to="/assessments/join" onClick={(e) => handleAuthClick("/assessments/join")}>
                  {t("home.join_assessment")}
                </Link>
              </div>
              <div className="footer-column">
                <h4>{t("home.footer_platform_heading")}</h4>
                <a href="#organizations">{t("home.nav_organizations")}</a>
                <a href="#about">{t("home.nav_about")}</a>
                <Link to="/login" onClick={(e) => handleAuthClick("/login")}>{t("nav.login")}</Link>
                <Link to="/register" onClick={(e) => handleAuthClick("/register")}>{t("home.get_started")}</Link>
              </div>
              <div className="footer-column">
                <h4>{t("home.footer_support_heading")}</h4>
                <Link to="/forgot-password" onClick={(e) => handleAuthClick("/forgot-password")}>
                  {t("home.footer_forgot_pw")}
                </Link>
                <a href="#about">{t("home.footer_docs")}</a>
                <a href="mailto:support@codearena.dev">{t("home.footer_contact")}</a>
              </div>
            </div>
            <div className="landing-footer-bottom">
              <p className="landing-footer-copy">
                © {new Date().getFullYear()} CodeArena. {t("footer.rights")}
              </p>
              <p className="landing-footer-copy">{t("home.footer_powered")}</p>
            </div>
          </footer>
        </div>
      </div>

      {/* Right Auth Panel (Slide-in) */}
      <div className="landing-auth-panel">
        <div className="landing-auth-inner">
          <div className="auth-card-glass">
            {/* Auth forms will be rendered here when panel opens */}
          </div>
        </div>
      </div>
    </div>
  );
}