import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import Layout from "../components/Layout";

function StatCard({ title, value, color, suffix }) {
  return (
    <div className={`card card-accent-${color || "primary"}`} style={{ padding: "var(--space-5)" }}>
      <div style={{ fontSize: "var(--text-xs)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-muted)", marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: "var(--text-3xl)", fontWeight: 800, color: "var(--heading)", lineHeight: 1.2 }}>
        {value}
        {suffix && <span style={{ fontSize: "var(--text-base)", fontWeight: 600, color: "var(--text-muted)", marginLeft: 4 }}>{suffix}</span>}
      </div>
    </div>
  );
}

function Bar({ label, value, max, color }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: "var(--text-sm)" }}>
        <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{label}</span>
        <span style={{ color: "var(--text-muted)" }}>{value}</span>
      </div>
      <div style={{ height: 8, background: "var(--surface-2)", borderRadius: "var(--radius-full)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color || "var(--color-primary)", borderRadius: "var(--radius-full)", transition: "width 0.6s ease-out" }} />
      </div>
    </div>
  );
}

const CATEGORY_COLORS = {
  LANGUAGE: "var(--color-primary)",
  WEB_DEV: "var(--color-secondary)",
  DSA: "var(--color-warning)",
  CLOUD: "var(--color-info)",
  DATABASE: "var(--color-primary)",
  SOFTWARE_ENG: "var(--color-secondary)",
  MILESTONE: "var(--color-accent)",
  ACHIEVEMENT: "var(--color-warning)",
  SKILL_PATH: "var(--color-info)",
  DOMAIN: "var(--color-accent)",
  ASSESSMENT: "var(--color-warning)",
  SKILL: "var(--color-secondary)",
};

const CATEGORY_LABELS = {
  LANGUAGE: "Language",
  WEB_DEV: "Web Dev",
  DSA: "DSA",
  CLOUD: "Cloud",
  DATABASE: "Database",
  SOFTWARE_ENG: "Software Eng",
  MILESTONE: "Milestone",
  ACHIEVEMENT: "Achievement",
  SKILL_PATH: "Skill Path",
  DOMAIN: "Domain",
  ASSESSMENT: "Assessment",
  SKILL: "Skill",
};

export default function AdminCertificationAnalytics() {
  const { t } = useTranslation();
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    api.get("/admin/certifications/analytics")
      .then(res => setAnalytics(res.data?.data))
      .catch(() => {});
  }, []);

  if (!analytics) {
    return (
      <Layout>
        <header className="page-header">
          <h1 className="page-title">{t("admin:cert_analytics.title")}</h1>
          <p className="page-subtitle">{t("admin:cert_analytics.loading")}</p>
        </header>
      </Layout>
    );
  }

  const maxPopular = Math.max(...(analytics.mostPopular || []).map(p => p.recipientCount), 1);
  const maxCategory = Math.max(...Object.values(analytics.categoryDistribution || {}), 1);

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">{t("admin:cert_analytics.title")}</h1>
        <p className="page-subtitle">{t("admin:cert_analytics.subtitle")}</p>
      </header>

      {/* Key metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "var(--space-4)", marginBottom: "var(--space-6)" }}>
        <StatCard title={t("admin:cert_analytics.total_certifications")} value={analytics.totalCertifications} color="primary" />
        <StatCard title={t("admin:cert_analytics.active_certifications")} value={analytics.activeCertifications} color="success" />
        <StatCard title={t("admin:cert_analytics.certificates_issued")} value={analytics.totalCertificatesIssued} color="info" />
        <StatCard title={t("admin:cert_analytics.completion_rate")} value={analytics.completionRate != null ? (analytics.completionRate * 100).toFixed(1) : "—"} suffix="%" color="warning" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-5)" }}>
        {/* Most Popular Certifications */}
        <div className="card" style={{ padding: 0 }}>
          <div className="section-head" style={{ padding: "var(--space-5) var(--space-6)", borderBottom: "1px solid var(--border-subtle)" }}>
            <h3 style={{ margin: 0, fontSize: "var(--text-lg)", fontWeight: 700, color: "var(--heading)" }}>{t("admin:cert_analytics.most_popular")}</h3>
          </div>
          <div style={{ padding: "var(--space-5) var(--space-6)" }}>
            {(!analytics.mostPopular || analytics.mostPopular.length === 0) ? (
              <p className="text-muted mb-0">{t("admin:cert_analytics.no_data")}</p>
            ) : (
              analytics.mostPopular.map((p, i) => (
                <Bar key={p.id} label={`${i + 1}. ${p.name}`} value={p.recipientCount} max={maxPopular} color={CATEGORY_COLORS[p.category] || "var(--color-primary)"} />
              ))
            )}
          </div>
        </div>

        {/* Category Distribution */}
        <div className="card" style={{ padding: 0 }}>
          <div className="section-head" style={{ padding: "var(--space-5) var(--space-6)", borderBottom: "1px solid var(--border-subtle)" }}>
            <h3 style={{ margin: 0, fontSize: "var(--text-lg)", fontWeight: 700, color: "var(--heading)" }}>{t("admin:cert_analytics.category_distribution")}</h3>
          </div>
          <div style={{ padding: "var(--space-5) var(--space-6)" }}>
            {(!analytics.categoryDistribution || Object.keys(analytics.categoryDistribution).length === 0) ? (
              <p className="text-muted mb-0">{t("admin:cert_analytics.no_data")}</p>
            ) : (
              Object.entries(analytics.categoryDistribution).map(([cat, count]) => (
                <Bar
                  key={cat}
                  label={CATEGORY_LABELS[cat] || t(`admin:cert_analytics.cat_${cat.toLowerCase()}`, { defaultValue: cat })}
                  value={count}
                  max={maxCategory}
                  color={CATEGORY_COLORS[cat] || "var(--color-primary)"}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
