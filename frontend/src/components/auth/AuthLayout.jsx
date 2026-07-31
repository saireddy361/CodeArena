import { useTranslation } from "react-i18next";
import ThemeToggle from "../ThemeToggle";
import LanguageSelector from "../LanguageSelector";
import Logo from "../Logo";
import "./AuthLayout.css";

const CODE_LINES = [
  {
    num: 1,
    indent: 0,
    tokens: [
      { type: "keyword", text: "public" },
      { type: "plain", text: " " },
      { type: "keyword", text: "class" },
      { type: "plain", text: " " },
      { type: "class", text: "Solution" },
      { type: "plain", text: " {" },
    ],
  },
  {
    num: 2,
    indent: 1,
    tokens: [
      { type: "keyword", text: "public" },
      { type: "plain", text: " " },
      { type: "keyword", text: "int" },
      { type: "plain", text: " " },
      { type: "function", text: "maxProfit" },
      { type: "plain", text: "(" },
      { type: "keyword", text: "int" },
      { type: "plain", text: "[] " },
      { type: "variable", text: "prices" },
      { type: "plain", text: ") {" },
    ],
  },
  {
    num: 3,
    indent: 2,
    tokens: [
      { type: "keyword", text: "int" },
      { type: "plain", text: " " },
      { type: "variable", text: "min" },
      { type: "plain", text: " = " },
      { type: "class", text: "Integer" },
      { type: "plain", text: "." },
      { type: "constant", text: "MAX_VALUE" },
      { type: "plain", text: ";" },
    ],
  },
  {
    num: 4,
    indent: 2,
    tokens: [
      { type: "keyword", text: "int" },
      { type: "plain", text: " " },
      { type: "variable", text: "profit" },
      { type: "plain", text: " = 0;" },
    ],
  },
  {
    num: 5,
    indent: 2,
    tokens: [
      { type: "keyword", text: "for" },
      { type: "plain", text: " (" },
      { type: "keyword", text: "int" },
      { type: "plain", text: " p : " },
      { type: "variable", text: "prices" },
      { type: "plain", text: ") {" },
    ],
  },
  {
    num: 6,
    indent: 3,
    tokens: [
      { type: "variable", text: "min" },
      { type: "plain", text: " = " },
      { type: "class", text: "Math" },
      { type: "plain", text: "." },
      { type: "function", text: "min" },
      { type: "plain", text: "(min, p);" },
    ],
  },
  {
    num: 7,
    indent: 3,
    tokens: [
      { type: "variable", text: "profit" },
      { type: "plain", text: " = " },
      { type: "class", text: "Math" },
      { type: "plain", text: "." },
      { type: "function", text: "max" },
      { type: "plain", text: "(profit, p - min);" },
    ],
  },
  {
    num: 8,
    indent: 2,
    tokens: [{ type: "plain", text: "}" }],
  },
  {
    num: 9,
    indent: 2,
    tokens: [
      { type: "keyword", text: "return" },
      { type: "plain", text: " " },
      { type: "variable", text: "profit" },
      { type: "plain", text: ";" },
    ],
  },
  {
    num: 10,
    indent: 0,
    tokens: [{ type: "plain", text: "}" }],
  },
];

/* Static demo widgets for the left showcase — Practice + Assessment only */
const METRIC_CHIPS = [
  { id: "ai-review", label: "AI Review", value: "9.2 / 10", icon: "✦", variant: "primary" },
  { id: "judge0", label: "Judge0", value: "Online", icon: "●", variant: "success" },
  { id: "practice", label: "Practice Problems", value: "1,284", icon: "▣", variant: "info" },
  { id: "assessments", label: "Assessments", value: "Live", icon: "◎", variant: "warning" },
  { id: "accepted", label: "Accepted", value: "42/42", icon: "✓", variant: "success" },
  { id: "runtime", label: "Runtime", value: "35 ms", icon: "⚡", variant: "info" },
  { id: "memory", label: "Memory", value: "14.2 MB", icon: "◆", variant: "primary" },
  { id: "success-rate", label: "Success Rate", value: "94%", icon: "▲", variant: "success" },
];

const FEATURE_PILLS = [
  { label: "AI Review", variant: "primary" },
  { label: "Judge0", variant: "success" },
  { label: "Practice", variant: "info" },
  { label: "Assessments", variant: "warning" },
];

export default function AuthLayout({ children }) {
  const { t } = useTranslation();
  return (
    <div className="auth-root auth-enter">
      <div className="auth-bg-layer" aria-hidden="true">
        <div className="mesh-gradient">
          <div className="blob blob-1" />
          <div className="blob blob-2" />
          <div className="blob blob-3" />
        </div>
        <div className="grid-pattern" />
      </div>

      <div className="auth-theme-toggle">
        <LanguageSelector />
        <ThemeToggle />
      </div>

      <aside className="auth-left">
        <div className="auth-left-content">
          <div className="auth-logo-section">
            <Logo size={34} showWordmark wordmarkSize="lg" className="auth-logo" />
          </div>

          <div className="auth-hero">
            <span className="auth-hero-eyebrow">{t("auth.auth_eyebrow")}</span>
            <h1 className="auth-hero-title">
              {t("auth.auth_hero_title")} <span className="accent">{t("auth.auth_hero_title_accent")}</span>
            </h1>
            <p className="auth-hero-subtitle">{t("auth.auth_hero_subtitle")}</p>
          </div>

          <div className="auth-illustration-wrapper">
            <div className="code-editor auth-showcase-editor" aria-hidden="true">
              <header className="editor-header">
                <div className="editor-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="editor-tabs">
                  <span className="tab active">Solution.java</span>
                  <span className="tab">TestCases.java</span>
                  <span className="tab">README.md</span>
                </div>
              </header>

              <div className="editor-content">
                <div className="line-numbers">
                  {CODE_LINES.map((line) => (
                    <span key={line.num} className={line.num === 7 ? "current" : ""}>
                      {line.num}
                    </span>
                  ))}
                </div>
                <div className="code-lines">
                  {CODE_LINES.map((line) => (
                    <div
                      key={line.num}
                      className={`code-line ${line.num === 7 ? "highlight" : ""}`}
                    >
                      <span className="indent">{" ".repeat(line.indent * 2)}</span>
                      {line.tokens.map((token, ti) => (
                        <span key={ti} className={`token token-${token.type}`}>
                          {token.text}
                        </span>
                      ))}
                      {line.num === 7 && <span className="cursor" />}
                    </div>
                  ))}
                </div>
              </div>

              <div className="editor-status">
                <div className="status-left">
                  <span className="badge accepted">Accepted</span>
                  <span className="divider" />
                  <span className="stat">
                    <strong>35 ms</strong>
                  </span>
                  <span className="divider" />
                  <span className="stat">
                    <strong>14.2 MB</strong>
                  </span>
                  <span className="divider" />
                  <span className="stat">42/42 tests</span>
                </div>
                <div className="status-right">
                  <span className="session-timer">⏱ 42:17</span>
                </div>
              </div>
            </div>

            <div className="floating-widgets auth-floating-grid">
              {METRIC_CHIPS.map((w) => (
                <div key={w.id} className={`floating-widget auth-float-chip ${w.variant}`}>
                  <span className="widget-icon" aria-hidden>
                    {w.icon}
                  </span>
                  <div className="widget-content">
                    <span className="widget-value">{w.value}</span>
                    <span className="widget-label">{w.label}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="auth-feature-pills">
              {FEATURE_PILLS.map((pill) => (
                <span key={pill.label} className={`auth-feature-pill ${pill.variant}`}>
                  <span className="dot" aria-hidden />
                  {pill.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-right">
        <div className="auth-card-wrapper">
          <div className="auth-card-glass">{children}</div>
        </div>
      </main>
    </div>
  );
}
