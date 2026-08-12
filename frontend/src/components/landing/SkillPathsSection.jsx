import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SectionHeading } from "./SectionHeading";

const PATH_ICONS = {
  Java: "☕",
  Python: "🐍",
  DSA: "🧩",
  SQL: "🗄️",
  AWS: "☁️",
  React: "⚛️",
  "Spring Boot": "🌱",
};

function PathCard({ path, i }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let raf;
    const target = path.progress || 0;
    const start = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      setPct(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, path.progress]);

  return (
    <motion.div
      ref={ref}
      className="landing-path-card"
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: (i % 4) * 0.05 }}
    >
      <div className="landing-path-head">
        <span className="landing-path-icon" aria-hidden="true">{PATH_ICONS[path.name] || "📘"}</span>
        <div className="landing-path-title">
          <strong>{path.name}</strong>
          <span>{path.meta}</span>
        </div>
        <span className="landing-path-pct">{pct}%</span>
      </div>
      <div className="landing-path-track" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label={path.name}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </motion.div>
  );
}

export default function SkillPathsSection() {
  const { t } = useTranslation();
  const paths = t("home2.paths", { returnObjects: true });
  const list = Array.isArray(paths) ? paths : [];

  return (
    <section id="paths" className="landing-section landing-section-alt">
      <div className="landing-section-inner">
        <SectionHeading
          eyebrow={t("home2.nav_paths")}
          title={t("home2.paths_heading")}
          subtitle={t("home2.paths_subheading")}
        />
        <div className="landing-paths-grid">
          {list.map((p, i) => (
            <PathCard key={p.name} path={p} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
