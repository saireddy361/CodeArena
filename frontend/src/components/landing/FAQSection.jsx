import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "./SectionHeading";

function FaqItem({ faq, isOpen, onToggle, index }) {
  const panelId = `landing-faq-panel-${index}`;
  const btnId = `landing-faq-btn-${index}`;
  return (
    <div className={`landing-faq-item ${isOpen ? "is-open" : ""}`}>
      <button
        type="button"
        className="landing-faq-q"
        id={btnId}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span>{faq.q}</span>
        <span className="landing-faq-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={btnId}
            className="landing-faq-a-wrap"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="landing-faq-a">{faq.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQSection() {
  const { t } = useTranslation();
  const faqs = t("home2.faq", { returnObjects: true });
  const list = Array.isArray(faqs) ? faqs : [];
  const [open, setOpen] = useState(0);
  const headRef = useRef(null);
  const headInView = useInView(headRef, { once: true, margin: "-80px" });

  return (
    <section id="faq" className="landing-section">
      <div className="landing-section-inner landing-faq-inner">
        <div ref={headRef}>
          <SectionHeading
            eyebrow="FAQ"
            title={t("home2.faq_heading")}
            subtitle={t("home2.faq_subheading")}
          />
        </div>
        <motion.div
          className="landing-faq-list"
          initial={{ opacity: 0, y: 24 }}
          animate={headInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {list.map((f, i) => (
            <FaqItem key={f.q} faq={f} index={i} isOpen={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
