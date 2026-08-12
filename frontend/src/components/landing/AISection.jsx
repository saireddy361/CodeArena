import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "./SectionHeading";

function useChatLoop(quick) {
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState("question"); // question | typing | answer | pause
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });

  useEffect(() => {
    if (!inView || hasStarted) return;
    setHasStarted(true);
    setStep(0);
  }, [inView, hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;
    const t = setTimeout(() => {
      if (phase === "question") {
        setPhase("typing");
      } else if (phase === "typing") {
        setPhase("answer");
      } else if (phase === "answer") {
        setPhase("pause");
      } else {
        const next = (step + 1) % quick.length;
        setStep(next);
        setPhase("question");
      }
    }, phase === "question" ? 2600 : phase === "typing" ? 1500 : phase === "answer" ? 3800 : 900);
    return () => clearTimeout(t);
  }, [phase, hasStarted, step, quick.length]);

  return { ref, step, phase };
}

export default function AISection() {
  const { t } = useTranslation();
  const quick = t("home2.ai_quick", { returnObjects: true });
  const responses = t("home2.ai_responses", { returnObjects: true });
  const q = Array.isArray(quick) ? quick : [];
  const r = Array.isArray(responses) ? responses : [];
  const { ref, step, phase } = useChatLoop(q);
  const showCursor = phase === "answer";

  return (
    <section id="ai" className="landing-ai-section">
      <div className="landing-section-inner landing-ai-inner">
        <div className="landing-ai-glow" aria-hidden="true" />
        <SectionHeading
          eyebrow={t("home2.ai_heading")}
          title={t("home2.ai_heading")}
          subtitle={t("home2.ai_subheading")}
        />

        <div className="landing-ai-layout">
          <div className="landing-ai-chat-wrap" ref={ref}>
            <div className="landing-ai-chat">
              <div className="landing-ai-chat-head">
                <div className="landing-ai-avatar" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 3 12.8 6.4 16 7.2 12.8 8 12 11.4 11.2 8 8 7.2 11.2 6.4z" />
                  </svg>
                </div>
                <div className="landing-ai-chat-id">
                  <strong>{t("home2.ai_title")}</strong>
                  <span className="landing-ai-online"><span className="landing-ai-online-dot" /> {t("home2.ai_online")}</span>
                </div>
              </div>

              <div className="landing-ai-chat-body">
                {q[step] && phase !== "question" && (
                  <motion.div
                    className="landing-ai-msg user"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    {q[step]}
                  </motion.div>
                )}

                {phase === "typing" && (
                  <div className="landing-ai-msg bot typing" aria-label="AI is typing">
                    <span className="landing-ai-typing"><i /><i /><i /></span>
                  </div>
                )}

                {phase === "answer" && r[step] && (
                  <motion.div
                    className="landing-ai-msg bot"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                  >
                    {r[step]}
                    {showCursor && <span className="landing-ai-cursor" aria-hidden="true" />}
                  </motion.div>
                )}

                {phase === "pause" && r[step] && (
                  <div className="landing-ai-msg bot">{r[step]}</div>
                )}
              </div>

              <div className="landing-ai-chat-input">
                <span className="landing-ai-input-placeholder">{t("home2.ai_placeholder")}</span>
                <span className="landing-ai-send" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 14-7-4 14-3-5-7-2z" /></svg>
                </span>
              </div>
            </div>

            <div className="landing-ai-float landing-ai-float-1" aria-hidden="true">
              <strong>92%</strong>
              <span>Interview readiness</span>
            </div>
            <div className="landing-ai-float landing-ai-float-2" aria-hidden="true">
              <span className="landing-ai-float-dot" />
              <strong>Skill path</strong>
              <span>SQL · 86%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
