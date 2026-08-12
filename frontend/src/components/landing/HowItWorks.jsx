import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "./SectionHeading";

const STEP_ICONS = ["user", "code", "bolt", "award", "clipboard", "briefcase"];

const ICONS = {
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />,
  code: <path d="m8 6-6 6 6 6M16 6l6 6-6 6" />,
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />,
  award: <><circle cx="12" cy="8" r="5" /><path d="m9 13-2 8 5-3 5 3-2-8" /></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 2h6v4H9z" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>,
};

function StepIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function StepRow({ s, i }) {
  const num = String(i + 1).padStart(2, "0");
  const itemRef = useRef(null);
  const inView = useInView(itemRef, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={itemRef}
      className="landing-step"
      initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="landing-step-marker">
        <StepIcon name={STEP_ICONS[i]} />
      </div>
      <div className="landing-step-card">
        <span className="landing-step-num">{num}</span>
        <h3>{s.title}</h3>
        <p>{s.desc}</p>
      </div>
    </motion.div>
  );
}

export default function HowItWorks() {
  const { t } = useTranslation();
  const steps = t("home2.how_steps", { returnObjects: true });
  const list = Array.isArray(steps) ? steps : [];
  const lineRef = useRef(null);
  const lineInView = useInView(lineRef, { once: true, margin: "-120px" });

  return (
    <section id="how" className="landing-section landing-section-alt">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow={t("home2.how_heading")}
          title={t("home2.how_heading")}
          subtitle={t("home2.how_subheading")}
        />
        <div className="landing-steps" ref={lineRef}>
          <motion.span
            className="landing-steps-line"
            initial={{ scaleY: 0 }}
            animate={lineInView ? { scaleY: 1 } : {}}
            transition={{ duration: 1.4, ease: "easeInOut" }}
            aria-hidden="true"
          />
          {list.map((s, i) => (
            <StepRow key={s.title} s={s} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
