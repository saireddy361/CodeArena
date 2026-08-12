import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const CODE_LINES = [
  { indent: 0, tokens: [{ type: "kw", text: "class" }, { type: "plain", text: " " }, { type: "cls", text: "Solution" }, { type: "plain", text: " {" }] },
  { indent: 1, tokens: [{ type: "kw", text: "public" }, { type: "plain", text: " " }, { type: "kw", text: "int" }, { type: "plain", text: " " }, { type: "fn", text: "maxProfit" }, { type: "plain", text: "(" }, { type: "kw", text: "int" }, { type: "plain", text: "[] " }, { type: "var", text: "prices" }, { type: "plain", text: ") {" }] },
  { indent: 2, tokens: [{ type: "kw", text: "int" }, { type: "plain", text: " " }, { type: "var", text: "minP" }, { type: "plain", text: " = " }, { type: "cls", text: "Integer" }, { type: "plain", text: "." }, { type: "cnst", text: "MAX_VALUE" }, { type: "plain", text: ";" }] },
  { indent: 2, tokens: [{ type: "kw", text: "int" }, { type: "plain", text: " " }, { type: "var", text: "best" }, { type: "plain", text: " = 0;" }] },
  { indent: 1, tokens: [] },
  { indent: 2, tokens: [{ type: "kw", text: "for" }, { type: "plain", text: " (" }, { type: "kw", text: "int" }, { type: "plain", text: " " }, { type: "var", text: "p" }, { type: "plain", text: " : " }, { type: "var", text: "prices" }, { type: "plain", text: ") {" }] },
  { indent: 3, tokens: [{ type: "var", text: "minP" }, { type: "plain", text: " = " }, { type: "cls", text: "Math" }, { type: "plain", text: "." }, { type: "fn", text: "min" }, { type: "plain", text: "(" }, { type: "var", text: "minP" }, { type: "plain", text: ", " }, { type: "var", text: "p" }, { type: "plain", text: ");" }] },
  { indent: 3, tokens: [{ type: "var", text: "best" }, { type: "plain", text: " = " }, { type: "cls", text: "Math" }, { type: "plain", text: "." }, { type: "fn", text: "max" }, { type: "plain", text: "(" }, { type: "var", text: "best" }, { type: "plain", text: ", " }, { type: "var", text: "p" }, { type: "plain", text: " - " }, { type: "var", text: "minP" }, { type: "plain", text: ");" }] },
  { indent: 2, tokens: [{ type: "plain", text: "}" }] },
  { indent: 1, tokens: [] },
  { indent: 2, tokens: [{ type: "kw", text: "return" }, { type: "plain", text: " " }, { type: "var", text: "best" }, { type: "plain", text: ";" }] },
  { indent: 1, tokens: [{ type: "plain", text: "}" }] },
  { indent: 0, tokens: [{ type: "plain", text: "}" }] },
];

export default function HeroSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [visibleLines, setVisibleLines] = useState(0);
  const [done, setDone] = useState(false);
  const editorRef = useRef(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setVisibleLines(i);
      if (i >= CODE_LINES.length) {
        clearInterval(timer);
        setTimeout(() => setDone(true), 350);
      }
    }, 90);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      setMouse({
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
      });
    };
    el.addEventListener("mousemove", onMove);
    return () => el.removeEventListener("mousemove", onMove);
  }, []);

  const quickToggles = useMemo(() => {
    const onScroll = () => {
      const s = window.scrollY;
      document.documentElement.style.setProperty("--hero-parallax", `${Math.min(1, s / 500) * 40}px`);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => quickToggles, [quickToggles]);

  return (
    <section className="landing-hero" aria-label="CodeArena hero">
      <div className="landing-hero-inner">
        <div className="landing-hero-copy">
          <span className="landing-hero-badge">
            <span className="landing-hero-badge-dot" />
            {t("home2.hero_badge")}
          </span>

          <h1 className="landing-hero-title">
            <span>{t("home2.hero_line_1")}</span>
            <span>{t("home2.hero_line_2")}</span>
            <span className="landing-hero-accent">{t("home2.hero_accent")}</span>
          </h1>

          <p className="landing-hero-sub">{t("home2.hero_subtitle")}</p>

          <div className="landing-hero-cta">
            <button type="button" className="btn landing-btn-primary landing-btn-xl" onClick={() => navigate("/register")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 3 14 9-14 9V3z" />
              </svg>
              {t("home2.start_coding")}
            </button>
            <button type="button" className="btn landing-btn-ghost landing-btn-xl" onClick={() => document.getElementById("showcase")?.scrollIntoView({ behavior: "smooth" })}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="m10 8 6 4-6 4V8z" />
              </svg>
              {t("home2.watch_demo")}
            </button>
          </div>

          <div className="landing-hero-trust">
            <div className="landing-hero-avatars" aria-hidden="true">
              {["JS", "AK", "RM", "PS"].map((n, i) => (
                <span key={n} className={`landing-hero-avatar av-${i + 1}`}>{n}</span>
              ))}
              <span className="landing-hero-avatar av-more">+1k</span>
            </div>
            <div className="landing-hero-trust-text">
              <div className="landing-hero-stars" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <svg key={i} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.7h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.04a1 1 0 0 0-.36 1.12l1.07 3.29c.3.92-.76 1.69-1.54 1.12l-2.8-2.04a1 1 0 0 0-1.18 0l-2.8 2.04c-.78.57-1.84-.2-1.54-1.12l1.07-3.29a1 1 0 0 0-.36-1.12L2.98 8.73c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.7l1.07-3.3z" /></svg>
                ))}
              </div>
              <span>{t("home2.hero_trust")}</span>
            </div>
          </div>
        </div>

        <div className="landing-hero-visual" ref={editorRef}>
          <div className="landing-hero-glow" style={{ "--mx": `${mouse.x * 100}%`, "--my": `${mouse.y * 100}%` }} aria-hidden="true" />

          <div className="landing-editor">
            <div className="landing-editor-top">
              <div className="landing-editor-dots" aria-hidden="true">
                <span /><span /><span />
              </div>
              <div className="landing-editor-tabs">
                <span className="landing-editor-tab active">Solution.java</span>
                <span className="landing-editor-tab">TestCases.java</span>
              </div>
              <div className="landing-editor-actions" aria-hidden="true">
                <span className="landing-editor-btn run">▶ Run</span>
                <span className="landing-editor-btn submit">✓ Submit</span>
              </div>
            </div>

            <div className="landing-editor-body">
              <div className="landing-editor-nums" aria-hidden="true">
                {CODE_LINES.map((_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
              <div className="landing-editor-code">
                {CODE_LINES.slice(0, visibleLines).map((line, li) => (
                  <div key={li} className="landing-editor-line" style={{ paddingLeft: `${line.indent * 18}px` }}>
                    {line.tokens.length === 0 ? "\u00A0" : line.tokens.map((tok, ti) => (
                      <span key={ti} className={`tok-${tok.type}`}>{tok.text}</span>
                    ))}
                    {li === visibleLines - 1 && !done && <span className="landing-editor-cursor" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="landing-editor-bottom">
              <div className="landing-editor-statusbar">
                <div className={`landing-editor-verdict ${done ? "ok" : ""}`}>
                  <span className="landing-editor-verdict-dot" />
                  {done ? t("home2.editor_accepted") : "Running…"}
                </div>
                <div className="landing-editor-meta" aria-hidden="true">
                  <span>42/42</span>
                  <span>35 ms</span>
                  <span>14.2 MB</span>
                  <span className="landing-editor-lang">JAVA</span>
                </div>
              </div>
            </div>
          </div>

          <div className="landing-hero-fcard fcard-xp" style={{ "--parallax": "calc(var(--hero-parallax, 0px) * 1)" }}>
            <span className="landing-fcard-kicker">XP earned</span>
            <strong className="landing-fcard-value">+120 XP</strong>
            <div className="landing-fcard-track"><span /></div>
          </div>

          <div className="landing-hero-fcard fcard-accepted" style={{ "--parallax": "calc(var(--hero-parallax, 0px) * -1.2)" }}>
            <span className="landing-fcard-check">✓</span>
            <div>
              <strong>Accepted</strong>
              <span>Beats 98.4%</span>
            </div>
          </div>

          <div className="landing-hero-fcard fcard-rank" style={{ "--parallax": "calc(var(--hero-parallax, 0px) * 0.6)" }}>
            <span className="landing-fcard-kicker">Leaderboard</span>
            <strong className="landing-fcard-value">#4 · 2,480 XP</strong>
            <span className="landing-fcard-sub">Top 1% this week</span>
          </div>

          <div className="landing-hero-fcard fcard-cert" style={{ "--parallax": "calc(var(--hero-parallax, 0px) * -0.7)" }}>
            <span className="landing-fcard-cert-icon">🏅</span>
            <div>
              <strong>Certificate unlocked</strong>
              <span>DSA Path · Verified</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
