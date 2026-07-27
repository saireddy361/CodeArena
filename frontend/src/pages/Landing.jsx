import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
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

const FEATURES = [
  {
    title: "Secure assessments",
    desc: "Companies and colleges run invitation-only coding tests with unique secret codes per candidate.",
    icon: ICONS.shield,
  },
  {
    title: "Online judge",
    desc: "150+ curated problems with sample and hidden cases, multi-language Judge0 evaluation.",
    icon: ICONS.bolt,
  },
  {
    title: "Live host dashboard",
    desc: "Monitor waiting rooms, submissions, violations, and leaderboards in real time.",
    icon: ICONS.dashboard,
  },
  {
    title: "Anti-cheat engine",
    desc: "Tab switch, blur, fullscreen exit, copy/paste, and DevTools detection with auto-submit.",
    icon: ICONS.shieldCheck,
  },
  {
    title: "Personal timers",
    desc: "Assessment window for joining + individual duration so every candidate gets a fair countdown.",
    icon: ICONS.clock,
  },
  {
    title: "Organization branding",
    desc: "Logo, colors, and 'Powered by CodeArena' landing pages for campus drives and hackathons.",
    icon: ICONS.building,
  },
];

const ORGS = [
  { name: "Campus drives", desc: "Hire at scale with invitation-only tests." },
  { name: "Hackathons", desc: "Timed arenas, live boards, automatic winners." },
  { name: "Internal exams", desc: "College midterms and skill certifications." },
  { name: "Skill certifications", desc: "Timed assessments for campus and teams." },
];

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
  const navigate = useNavigate();
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [authOpen, setAuthOpen] = useState(false);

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
              <a href="#features">Features</a>
              <a href="#organizations">Organizations</a>
              <a href="#assessments">Assessments</a>
              <a href="#leaderboard">Leaderboard</a>
              <a href="#about">About</a>
            </nav>
            <div className="landing-nav-actions">
              <ThemeToggle />
              <Link to="/login" className="btn btn-secondary btn-sm landing-nav-login" onClick={(e) => handleAuthClick("/login")}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary landing-nav-cta" onClick={(e) => handleAuthClick("/register")}>
                Get Started
              </Link>
            </div>
          </header>

          <section className="landing-hero">
            <div className="landing-hero-copy">
              <span className="landing-badge">AI-Powered Coding Assessment Platform</span>
              <h1>
                <span className="hero-line" style={{ "--line-index": 1 }}>Build.</span>
                <span className="hero-line" style={{ "--line-index": 2 }}>Compete.</span>
                <span className="hero-line" style={{ "--line-index": 3 }}>
                  <span className="landing-gradient-text">Get Hired.</span>
                </span>
              </h1>
              <p className="landing-hero-lead">
                CodeArena is a complete coding assessment platform for companies,
                colleges, and organizations — secure invitations, automatic
                evaluation, live monitoring, anti-cheating, AI code review, and leaderboards.
              </p>
              <div className="landing-hero-cta">
                <Link to="/register" className="btn btn-primary btn-xl" onClick={(e) => handleAuthClick("/register")}>
                  Get Started free
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg" onClick={(e) => handleAuthClick("/login")}>
                  Login
                </Link>
                <Link to="/assessments/join" className="btn btn-ghost" onClick={(e) => handleAuthClick("/assessments/join")}>
                  Join assessment
                </Link>
              </div>
              <div className="landing-hero-stats">
                <div className="landing-stat">
                  <strong>1,200+</strong>
                  <span>Problems</span>
                </div>
                <div className="landing-stat">
                  <strong>12</strong>
                  <span>Languages</span>
                </div>
                <div className="landing-stat">
                  <strong>94%</strong>
                  <span>Accept rate</span>
                </div>
                <div className="landing-stat">
                  <strong>Judge0</strong>
                  <span>Online</span>
                </div>
              </div>
              <ul className="landing-hero-meta">
                <li>
                  <strong>Guests welcome</strong> — no account needed
                </li>
                <li>
                  <strong>Personal timers</strong> per candidate
                </li>
                <li>
                  <strong>AI code review</strong> on every submission
                </li>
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
                      <span className="contest-timer">⏱ 42:17</span>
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
                  <div className="landing-float-card landing-float-contest">
                    <span className="landing-float-kicker">Weekly Contest #48</span>
                    <p>Rank <strong>#124</strong></p>
                    <small>Rating 1895 · +42</small>
                  </div>
                  <div className="landing-float-card landing-float-judge">
                    <span className="landing-float-dot" />
                    <div>
                      <strong>Judge0</strong>
                      <small>All systems operational</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="features" className="landing-section">
            <div className="landing-section-head">
              <h2>Everything for professional assessments</h2>
              <p>
                From invitation email to winners podium — one secure Assessment
                Arena module.
              </p>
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
              <h2>Built for organizations</h2>
              <p>
                Companies, colleges, and clubs host assessments with their logo,
                colors, and recruitment year.
              </p>
            </div>
            <div className="landing-feature-grid landing-feature-grid-4">
              {ORGS.map((o) => (
                <article key={o.name} className="landing-feature-card card card-interactive">
                  <h3>{o.name}</h3>
                  <p>{o.desc}</p>
                </article>
              ))}
            </div>
            <div className="landing-hero-cta" style={{ justifyContent: "center", marginTop: 28 }}>
              <Link to="/register" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/register")}>
                Create organization assessment
              </Link>
            </div>
          </section>

          <section id="assessments" className="landing-section">
            <div className="landing-section-head">
              <h2>Practice & Assessment Arena</h2>
              <p>
                Practice Module for learning. Assessment Module for hiring tests,
                exams, and hackathons. Keep permissions clean and codebases separate.
              </p>
            </div>
            <div className="landing-feature-grid">
              <article className="landing-feature-card card card-interactive">
                <h3>Practice Module</h3>
                <p>Individual coding practice, XP, streaks, and public leaderboards.</p>
              </article>
              <article className="landing-feature-card card card-interactive">
                <h3>Assessment Module</h3>
                <p>
                  Invitation-only assessments, guest join wizard, host monitoring,
                  and results export.
                </p>
              </article>
              <article className="landing-feature-card card card-interactive">
                <h3>Live host dashboard</h3>
                <p>Monitor waiting rooms, submissions, and leaderboards in real time.</p>
              </article>
            </div>
            <div className="landing-hero-cta" style={{ justifyContent: "center", marginTop: 28 }}>
              <Link to="/assessments" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/assessments")}>
                Assessment Arena
              </Link>
            </div>
          </section>

          <section id="leaderboard" className="landing-section landing-section-alt">
            <div className="landing-section-head">
              <h2>Leaderboards that matter</h2>
              <p>
                Rank by score, acceptance %, runtime, and submission time. Crown top
                1 / 3 / 5 / 10 winners automatically.
              </p>
            </div>
            <div className="landing-hero-cta" style={{ justifyContent: "center" }}>
              <Link to="/leaderboard" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/leaderboard")}>
                View global leaderboard
              </Link>
            </div>
          </section>

          <section id="about" className="landing-section">
            <div className="landing-section-head">
              <h2>About CodeArena</h2>
              <p>
                A full-stack coding skill and assessment platform — practice
                problems and organization-grade Assessment Arena with secure
                sessions, guest participation, AI code review, and Judge0 evaluation.
              </p>
            </div>
          </section>

          <section className="landing-cta">
            <div className="landing-cta-inner">
              <h2>Ready to run your next assessment?</h2>
              <p>
                Create a free host account, invite candidates by email, and open the
                waiting room — no candidate accounts required.
              </p>
              <div className="landing-hero-cta">
                <Link to="/register" className="btn btn-primary btn-lg" onClick={(e) => handleAuthClick("/register")}>
                  Get Started
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg" onClick={(e) => handleAuthClick("/login")}>
                  Login
                </Link>
              </div>
            </div>
          </section>

          <footer className="landing-footer">
            <div className="landing-footer-grid">
              <div className="landing-footer-brand-col">
                <Logo size={28} showWordmark wordmarkSize="sm" />
                <p>
                  Practice problems, host secure assessments, and hire with confidence —
                  built for developers, campuses, and engineering teams.
                </p>
                <span className="landing-footer-tag">Practice · Assess · Hire</span>
              </div>
              <div className="footer-column">
                <h4>Product</h4>
                <a href="#features">Features</a>
                <a href="#assessments">Assessments</a>
                <a href="#leaderboard">Leaderboard</a>
                <Link to="/assessments/join" onClick={(e) => handleAuthClick("/assessments/join")}>
                  Join assessment
                </Link>
              </div>
              <div className="footer-column">
                <h4>Platform</h4>
                <a href="#organizations">Organizations</a>
                <a href="#about">About</a>
                <Link to="/login" onClick={(e) => handleAuthClick("/login")}>Login</Link>
                <Link to="/register" onClick={(e) => handleAuthClick("/register")}>Get started</Link>
              </div>
              <div className="footer-column">
                <h4>Support</h4>
                <Link to="/forgot-password" onClick={(e) => handleAuthClick("/forgot-password")}>
                  Forgot password
                </Link>
                <a href="#about">Documentation</a>
                <a href="mailto:support@codearena.dev">Contact</a>
              </div>
            </div>
            <div className="landing-footer-bottom">
              <p className="landing-footer-copy">
                © {new Date().getFullYear()} CodeArena. All rights reserved.
              </p>
              <p className="landing-footer-copy">Powered by Judge0 · AI review ready</p>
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