import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useTranslation } from "react-i18next";

function useCountUp(target) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  useEffect(() => {
    if (!inView) return undefined;
    const duration = 1600;
    let raf;
    let startTime;
    const tick = (now) => {
      if (!startTime) startTime = now;
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(eased * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target]);

  return { ref, value, started: inView };
}

function StatCard({ stat }) {
  const { ref, value } = useCountUp(stat.value);
  return (
    <div className="landing-stat">
      <div className="landing-stat-num" ref={ref}>
        {value.toLocaleString()}
        <span>{stat.suffix}</span>
      </div>
      <div className="landing-stat-label">{stat.label}</div>
    </div>
  );
}

export default function TrustedNumbers() {
  const { t } = useTranslation();
  const stats = t("home2.stats", { returnObjects: true });
  const list = Array.isArray(stats) ? stats : [];

  return (
    <section className="landing-stats" aria-label={t("home2.stats_heading")}>
      <div className="landing-stats-inner">
        <h2 className="landing-stats-title">{t("home2.stats_heading")}</h2>
        <p className="landing-stats-sub">{t("home2.stats_subheading")}</p>
        <div className="landing-stats-grid">
          {list.map((s) => (
            <StatCard key={s.label} stat={s} />
          ))}
        </div>
      </div>
    </section>
  );
}
