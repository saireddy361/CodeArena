import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";
import "../styles/landing.css";

const FEATURES = [
  {
    title: "150 curated problems",
    desc: "Easy, Medium, and Hard challenges with sample tests, hidden cases, and clear constraints.",
    icon: "📘",
  },
  {
    title: "Multi-language judge",
    desc: "Code in Java, Python, C++, C, or JavaScript with sandboxed evaluation via Judge0.",
    icon: "⚡",
  },
  {
    title: "XP, levels & streaks",
    desc: "Earn points on first solve, climb levels, keep daily streaks, and unlock badges.",
    icon: "🏆",
  },
  {
    title: "Live leaderboards",
    desc: "Compete globally, weekly, or by language — ranked by XP, accuracy, or runtime.",
    icon: "📊",
  },
  {
    title: "Hints & editorials",
    desc: "Unlock progressive hints when stuck, and study editorials after solving or enough attempts.",
    icon: "💡",
  },
  {
    title: "Monaco code editor",
    desc: "A full IDE-style editor with starter templates, run samples, and full submit.",
    icon: "⌨️",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Create your account",
    desc: "Register with email OTP and set up your coding profile in minutes.",
  },
  {
    n: "02",
    title: "Pick a problem",
    desc: "Filter by difficulty, topic, or status — then open the workspace.",
  },
  {
    n: "03",
    title: "Run, submit, climb",
    desc: "Test against samples, submit for full judging, and watch your XP grow.",
  },
];

const LANGS = ["Java", "Python", "C++", "C", "JavaScript"];

export default function Landing() {
  const navigate = useNavigate();
  /** null | "login" | "register" */
  const [authMode, setAuthMode] = useState(null);
  const authOpen = authMode != null;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const role = localStorage.getItem("role");
    navigate(role === "ADMIN" ? "/admin" : "/dashboard", { replace: true });
  }, [navigate]);

  useEffect(() => {
    if (!authOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setAuthMode(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authOpen]);

  const openLogin = (e) => {
    e?.preventDefault?.();
    setAuthMode("login");
  };

  const openRegister = (e) => {
    e?.preventDefault?.();
    setAuthMode("register");
  };

  const closeAuth = () => setAuthMode(null);

  return (
    <div className={`landing-shell ${authOpen ? "auth-open" : ""}`}>
      {/* LEFT — marketing (slides left when auth opens) */}
      <div className="landing-main">
        <div className="landing">
          <header className="landing-nav">
            <button
              type="button"
              className="landing-nav-brand"
              onClick={closeAuth}
              aria-label="CodeArena home"
            >
              <Logo size={36} showWordmark wordmarkSize="md" />
            </button>
            <nav className="landing-nav-links" aria-label="Primary">
              <a href="#features" onClick={closeAuth}>
                Features
              </a>
              <a href="#how" onClick={closeAuth}>
                How it works
              </a>
              <a href="#languages" onClick={closeAuth}>
                Languages
              </a>
            </nav>
            <div className="landing-nav-actions">
              <ThemeToggle />
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm landing-btn"
                onClick={openLogin}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm landing-btn"
                onClick={openRegister}
              >
                Get started
              </button>
            </div>
          </header>

          <section className="landing-hero">
            <div className="landing-hero-copy">
              <span className="landing-badge">Programming skill platform</span>
              <h1>
                Practice. Compete.
                <br />
                <span className="landing-gradient-text">Level up your code.</span>
              </h1>
              <p className="landing-hero-lead">
                CodeArena is a full-stack coding arena with multi-language judging,
                XP progression, leaderboards, and a problem bank built for real
                practice — not just tutorials.
              </p>
              <div className="landing-hero-cta">
                <button
                  type="button"
                  className="btn btn-primary btn-lg landing-btn"
                  onClick={openRegister}
                >
                  Start practicing free
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-lg landing-btn"
                  onClick={openLogin}
                >
                  I already have an account
                </button>
              </div>
              <ul className="landing-hero-meta">
                <li>
                  <strong>150+</strong> problems
                </li>
                <li>
                  <strong>5</strong> languages
                </li>
                <li>
                  <strong>Live</strong> judge & XP
                </li>
              </ul>
            </div>

            <div className="landing-hero-visual" aria-hidden="true">
              <div className="landing-mock">
                <div className="landing-mock-bar">
                  <span />
                  <span />
                  <span />
                  <em>Two Sum · Medium · 25 XP</em>
                </div>
                <div className="landing-mock-body">
                  <div className="landing-mock-left">
                    <div className="landing-mock-line w90" />
                    <div className="landing-mock-line w70" />
                    <div className="landing-mock-line w85" />
                    <div className="landing-mock-chip-row">
                      <i className="chip easy">Easy</i>
                      <i className="chip xp">+25 XP</i>
                    </div>
                    <div className="landing-mock-line w60" />
                    <div className="landing-mock-line w75" />
                  </div>
                  <div className="landing-mock-right">
                    <pre>{`def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i`}</pre>
                    <div className="landing-mock-actions">
                      <span className="run">▶ Run</span>
                      <span className="submit">✓ Submit</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="landing-float landing-float-xp">
                <strong>+50 XP</strong>
                <span>Hard problem solved</span>
              </div>
              <div className="landing-float landing-float-rank">
                <strong>#12</strong>
                <span>Global rank</span>
              </div>
            </div>
          </section>

          <section id="features" className="landing-section">
            <div className="landing-section-head">
              <h2>Everything you need to train seriously</h2>
              <p>
                From first “Hello World” AC to hard-problem streaks — one place to
                practice and measure progress.
              </p>
            </div>
            <div className="landing-feature-grid">
              {FEATURES.map((f) => (
                <article key={f.title} className="landing-feature-card">
                  <span className="landing-feature-icon" aria-hidden>
                    {f.icon}
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </article>
              ))}
            </div>
          </section>

          <section id="how" className="landing-section landing-section-alt">
            <div className="landing-section-head">
              <h2>How it works</h2>
              <p>Three steps from zero to ranked.</p>
            </div>
            <ol className="landing-steps">
              {STEPS.map((s) => (
                <li key={s.n}>
                  <span className="landing-step-n">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="languages" className="landing-section">
            <div className="landing-section-head">
              <h2>Code in the languages you use</h2>
              <p>Starter templates load automatically for every problem.</p>
            </div>
            <div className="landing-lang-row">
              {LANGS.map((lang) => (
                <span key={lang} className="landing-lang-chip">
                  {lang}
                </span>
              ))}
            </div>
          </section>

          <section className="landing-cta">
            <div className="landing-cta-inner">
              <h2>Ready to enter the arena?</h2>
              <p>
                Create a free account, solve your first problem, and start building
                your coding streak today.
              </p>
              <div className="landing-hero-cta">
                <button
                  type="button"
                  className="btn btn-primary btn-lg landing-btn"
                  onClick={openRegister}
                >
                  Create free account
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-lg landing-btn"
                  onClick={openLogin}
                >
                  Log in
                </button>
              </div>
            </div>
          </section>

          <footer className="landing-footer">
            <div className="landing-footer-brand">
              <Logo size={28} showWordmark wordmarkSize="sm" />
              <span>Practice · Compete · Level up</span>
            </div>
            <div className="landing-footer-links">
              <button type="button" className="landing-footer-btn" onClick={openLogin}>
                Log in
              </button>
              <button type="button" className="landing-footer-btn" onClick={openRegister}>
                Register
              </button>
              <Link to="/forgot-password">Forgot password</Link>
            </div>
            <p className="landing-footer-copy">
              © {new Date().getFullYear()} CodeArena · Skill development platform
            </p>
          </footer>
        </div>
      </div>

      {/* RIGHT — auth panel slides in */}
      <aside
        className={`landing-auth-panel ${authOpen ? "is-open" : ""}`}
        aria-hidden={!authOpen}
        aria-label={authMode === "register" ? "Register" : "Login"}
      >
        <div className="landing-auth-inner">
          {authMode === "login" && (
            <LoginForm
              embedded
              onClose={closeAuth}
              onSwitchRegister={() => setAuthMode("register")}
            />
          )}
          {authMode === "register" && (
            <RegisterForm
              embedded
              onClose={closeAuth}
              onSwitchLogin={() => setAuthMode("login")}
            />
          )}
        </div>
      </aside>

      {/* Mobile dimmer when auth open */}
      {authOpen && (
        <button
          type="button"
          className="landing-auth-backdrop"
          aria-label="Close auth panel"
          onClick={closeAuth}
        />
      )}
    </div>
  );
}
