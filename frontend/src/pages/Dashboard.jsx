import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../api/axios";
import "../components/DashboardCard.css";

const getStatusBadgeClass = (status) => {
  switch (status) {
    case "ACCEPTED":
      return "badge-success";
    case "WRONG_ANSWER":
      return "badge-error";
    case "TIME_LIMIT_EXCEEDED":
    case "MEMORY_LIMIT_EXCEEDED":
    case "RUNTIME_ERROR":
    case "COMPILATION_ERROR":
      return "badge-warning";
    default:
      return "badge-muted";
  }
};

const HEATMAP_COLORS = [
  "var(--surface-2)",
  "var(--color-accent-tint)",
  "rgba(34,197,94,0.35)",
  "rgba(34,197,94,0.55)",
  "var(--color-accent)",
];

function getHeatColor(count) {
  if (!count || count <= 0) return HEATMAP_COLORS[0];
  if (count <= 2) return HEATMAP_COLORS[1];
  if (count <= 5) return HEATMAP_COLORS[2];
  if (count <= 10) return HEATMAP_COLORS[3];
  return HEATMAP_COLORS[4];
}

function generateHeatmapData(activityTimeline) {
  const map = {};
  (activityTimeline || []).forEach((a) => {
    if (a.date) map[a.date] = a.count;
  });

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const end = new Date(today);
  const start = new Date(today);
  start.setDate(start.getDate() - 364);
  start.setDate(start.getDate() - start.getDay());

  const days = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    days.push({
      date: key,
      count: map[key] || 0,
      day: cursor.getDay(),
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function Heatmap({ data }) {
  return (
    <>
      <div className="profile-heatmap-scroll">
        <div
          className="profile-heatmap"
          style={{ gridTemplateColumns: `repeat(${Math.ceil(data.length / 7)}, 14px)` }}
        >
          {data.map((d) => (
            <div
              key={d.date}
              className="profile-heatmap-cell"
              style={{ background: getHeatColor(d.count) }}
              title={`${d.date}: ${d.count} submission${d.count !== 1 ? "s" : ""}`}
            />
          ))}
        </div>
      </div>
      <div className="profile-heatmap-legend">
        <span>Less</span>
        {HEATMAP_COLORS.map((c, i) => (
          <div key={i} className="profile-heatmap-legend-cell" style={{ background: c }} />
        ))}
        <span>More</span>
      </div>
    </>
  );
}

function scheduleColor(kind) {
  switch (kind) {
    case "REMINDER": return "var(--color-error)";
    case "ASSESSMENT": return "var(--color-primary-soft)";
    case "CERTIFICATE": return "#D97706";
    case "CONTEST": return "#F97316";
    case "TASK": return "var(--color-primary)";
    default: return "var(--color-secondary)";
  }
}

function scheduleWhen(at) {
  if (!at) return "";
  const d = new Date(at);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return time;
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + " · " + time;
}

export default function Dashboard() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [schedule, setSchedule] = useState([]);
  const name =
    localStorage.getItem("fullName") ||
    localStorage.getItem("name") ||
    t("nav.user");

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.get("/dashboard");
      setData(res.data?.data || null);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
    // Today's Schedule widget — calendar reminders, tasks, assessments.
    try {
      const res = await api.get("/calendar/upcoming", { params: { limit: 8 } });
      setSchedule(res.data?.data || []);
    } catch {
      /* calendar module unavailable — widget stays empty */
    }
  };

  const cards = [
    { title: t("dashboard.total_xp"), value: data?.totalXp ?? "—", accent: "primary", to: "/leaderboard" },
    { title: t("dashboard.level"), value: data?.level != null ? `Lv ${data.level}` : "—", accent: "primary", to: "/profile" },
    { title: t("dashboard.problems"), value: data?.problems ?? "—", accent: "info", to: "/problems" },
    { title: t("dashboard.solved"), value: data?.solved ?? "—", accent: "success", to: "/submissions" },
    { title: t("dashboard.submissions"), value: data?.submissions ?? "—", accent: "warning", to: "/submissions" },
    { title: t("dashboard.accuracy"), value: data?.accuracy ?? "—", accent: "info", to: "/submissions" },
    { title: t("dashboard.rank"), value: data?.rank ? `#${data.rank}` : "—", accent: "primary", to: "/leaderboard" },
    { title: t("dashboard.streak"), value: data?.currentStreak != null ? `🔥 ${data.currentStreak}` : "—", accent: "warning", to: "/profile" },
  ];

  const languages = data?.languageBreakdown
    ? Object.entries(data.languageBreakdown)
    : [];

  const getProgressPercent = () => {
    if (!data) return 0;
    const xp = data.totalXp ?? 0;
    const xpToNext = data.xpToNextLevel ?? 0;
    const totalForLevel = xp + xpToNext;
    if (totalForLevel === 0) return 0;
    const percent = Math.max(8, Math.min(100, (xp / totalForLevel) * 100));
    return Math.round(percent);
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <header className="page-header">
            <h1 className="page-title">{t("dashboard.welcome_back", { name })}</h1>
            <p className="page-subtitle">{t("dashboard.subtitle")}</p>
          </header>

          <section className="section-card" aria-labelledby="compiler-heading">
            <header className="section-head">
              <h3 id="compiler-heading" className="section-title">{t("dashboard.online_compiler")}</h3>
            </header>
            <div className="section-body">
              <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between">
                <p className="text-muted mb-0" style={{ maxWidth: 520 }}>
                  {t("dashboard.compiler_desc")}
                </p>
                <Link to="/sandbox" className="btn btn-primary">
                  {t("dashboard.open_compiler")}
                </Link>
              </div>
            </div>
          </section>

          {loading ? (
            <section className="dashboard-skeleton" aria-busy="true" aria-label={t("dashboard.loading")}>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 112, borderRadius: "var(--radius-card)" }} />
              ))}
            </section>
          ) : (
            <>
              <section aria-labelledby="stats-heading" className="stat-section">
                <h2 id="stats-heading" className="visually-hidden">{t("dashboard.statistics")}</h2>
                <motion.div className="stat-grid" role="list">
                  {cards.map((card, i) => (
                    <motion.div
                      key={card.title}
                      role="listitem"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: i * 0.05 }}
                    >
                      <Link
                        to={card.to}
                        className={`card card-interactive card-accent-${card.accent}`}
                      >
                        <h6 className="stat-title">{card.title}</h6>
                        <h1 className="stat-value">{card.value}</h1>
                      </Link>
                    </motion.div>
                  ))}
                </motion.div>
              </section>

              {(data?.xpToNextLevel != null || data?.level != null) && (
                <section className="section-card mt-6" aria-labelledby="xp-heading">
                  <header className="section-head">
                    <h3 id="xp-heading" className="section-title">
                      {t("dashboard.level_xp", { level: data?.level ?? 1, xp: data?.totalXp ?? 0 })}
                    </h3>
                  </header>
                  <div className="section-body">
                    <p className="text-muted mb-3">
                      {t("dashboard.xp_to_next", { count: data?.xpToNextLevel ?? 0 })}
                    </p>
                    <div
                      className="progress"
                      role="progressbar"
                      aria-valuenow={getProgressPercent()}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={t("dashboard.xp_progress")}
                    >
                      <div
                        className="progress-bar"
                        style={{ width: `${getProgressPercent()}%` }}
                      />
                    </div>
                  </div>
                </section>
              )}

              <section aria-labelledby="difficulty-heading" className="stat-section">
                <h2 id="difficulty-heading" className="visually-hidden">{t("dashboard.difficulty_breakdown")}</h2>
                <div
                  className="stat-grid"
                  style={{
                    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                  }}
                  role="list"
                >
                  <div className="card card-interactive card-accent-success" role="listitem">
                    <h6 className="stat-title">{t("dashboard.easy_solved")}</h6>
                    <h1 className="stat-value">{data?.easySolved ?? 0}</h1>
                  </div>
                  <div className="card card-interactive card-accent-warning" role="listitem">
                    <h6 className="stat-title">{t("dashboard.medium_solved")}</h6>
                    <h1 className="stat-value">{data?.mediumSolved ?? 0}</h1>
                  </div>
                  <div className="card card-interactive card-accent-error" role="listitem">
                    <h6 className="stat-title">{t("dashboard.hard_solved")}</h6>
                    <h1 className="stat-value">{data?.hardSolved ?? 0}</h1>
                  </div>
                  <div className="card card-interactive card-accent-warning" role="listitem">
                    <h6 className="stat-title">{t("dashboard.longest_streak")}</h6>
                    <h1 className="stat-value">{data?.longestStreak ?? 0}</h1>
                  </div>
                </div>
              </section>

              <section className="section-card mt-6" aria-labelledby="heatmap-heading">
                <header className="section-head">
                  <h3 id="heatmap-heading" className="section-title">{t("dashboard.recent_activity")}</h3>
                </header>
                <div className="section-body">
                  <Heatmap data={generateHeatmapData(data?.activityTimeline)} />
                </div>
              </section>

              {data?.badges?.length > 0 && (
                <section className="section-card mt-6" aria-labelledby="badges-heading">
                  <header className="section-head">
                    <h3 id="badges-heading" className="section-title">{t("dashboard.badges")}</h3>
                  </header>
                  <div className="section-body d-flex gap-3 flex-wrap">
                    {data.badges.map((b) => (
                      <div
                        key={b.badgeCode}
                        className="badge-chip"
                        title={b.description}
                      >
                        <strong>{b.title}</strong>
                        <span className="text-muted" style={{ fontSize: "var(--text-xs)" }}>
                          {b.badgeCode}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="section-card mt-6" aria-labelledby="schedule-heading">
                <header className="section-head">
                  <h3 id="schedule-heading" className="section-title">{t("calendar:today_schedule")}</h3>
                  <Link to="/calendar" className="btn btn-outline-secondary btn-sm">
                    {t("calendar:view_calendar")}
                  </Link>
                </header>
                <div className="section-body">
                  {schedule.length === 0 ? (
                    <p className="activity-empty">{t("calendar:today_schedule_empty")}</p>
                  ) : (
                    <div className="dashboard-schedule">
                      {schedule.map((s, i) => (
                        <Link key={`${s.kind}-${s.refId || i}-${i}`} to="/calendar" className="dash-schedule-item">
                          <i style={{ background: scheduleColor(s.kind) }} />
                          <span className="dash-schedule-title">{s.title}</span>
                          <span className="dash-schedule-kind">{s.kind.toLowerCase()}</span>
                          <span className="dash-schedule-when">{scheduleWhen(s.at)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section className="dashboard-grid" aria-labelledby="activity-heading">
                <h2 id="activity-heading" className="visually-hidden">{t("dashboard.activity_overview")}</h2>

                <div className="section-card">
                  <header className="section-head">
                    <h3 id="lang-heading" className="section-title">{t("dashboard.language_usage")}</h3>
                  </header>
                  <div className="section-body">
                    {languages.length === 0 ? (
                      <p className="activity-empty">{t("dashboard.no_submissions")}</p>
                    ) : (
                      <ul className="lang-list">
                        {languages.map(([lang, count]) => (
                          <li key={lang}>
                            <span className="fw-bold">{lang}</span>
                            <span className="badge badge-primary">{count}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="section-card">
                  <header className="section-head">
                    <h3 id="submissions-heading" className="section-title">{t("dashboard.recent_submissions")}</h3>
                  </header>
                  <div className="section-body">
                    {!data?.recentSubmissions?.length ? (
                      <p className="activity-empty">{t("dashboard.no_activity")}</p>
                    ) : (
                      <div className="table-wrap recent-activity-table">
                        <table className="table align-middle mb-0" role="table">
                          <thead>
                            <tr>
                              <th scope="col">{t("dashboard.problem_col")}</th>
                              <th scope="col">{t("dashboard.language_col")}</th>
                              <th scope="col">{t("dashboard.status_col")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.recentSubmissions.map((s) => (
                              <tr key={s.id}>
                                <td className="fw-bold">{s.problem}</td>
                                <td>{s.language}</td>
                                <td>
                                  <span className={`badge ${getStatusBadgeClass(s.status)}`}>
                                    {s.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section className="section-card mt-6" aria-labelledby="actions-heading">
                <header className="section-head">
                  <h3 id="actions-heading" className="section-title">{t("dashboard.quick_actions")}</h3>
                </header>
                <div className="section-body d-flex gap-3 flex-wrap quick-actions">
                  <Link to="/assessments" className="btn btn-primary">
                    {t("dashboard.assessment_arena")}
                  </Link>
                  <Link to="/sandbox" className="btn btn-secondary">
                    {t("dashboard.online_compiler")}
                  </Link>
                  <Link to="/problems" className="btn btn-secondary">
                    {t("dashboard.browse_problems")}
                  </Link>
                  <Link to="/leaderboard" className="btn btn-secondary">
                    {t("dashboard.view_leaderboard")}
                  </Link>
                  <Link to="/profile" className="btn btn-secondary">
                    {t("dashboard.my_profile")}
                  </Link>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
