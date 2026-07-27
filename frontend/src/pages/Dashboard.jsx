import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Logo from "../components/Logo";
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

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const name =
    localStorage.getItem("fullName") ||
    localStorage.getItem("name") ||
    "Coder";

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
  };

  const cards = [
    {
      title: "Total XP",
      value: data?.totalXp ?? "—",
      accent: "primary",
      to: "/leaderboard",
    },
    {
      title: "Level",
      value: data?.level != null ? `Lv ${data.level}` : "—",
      accent: "primary",
      to: "/profile",
    },
    {
      title: "Problems",
      value: data?.problems ?? "—",
      accent: "info",
      to: "/problems",
    },
    {
      title: "Solved",
      value: data?.solved ?? "—",
      accent: "success",
      to: "/submissions",
    },
    {
      title: "Submissions",
      value: data?.submissions ?? "—",
      accent: "warning",
      to: "/submissions",
    },
    {
      title: "Accuracy",
      value: data?.accuracy ?? "—",
      accent: "info",
      to: "/submissions",
    },
    {
      title: "Rank",
      value: data?.rank ? `#${data.rank}` : "—",
      accent: "primary",
      to: "/leaderboard",
    },
    {
      title: "Streak",
      value: data?.currentStreak != null ? `🔥 ${data.currentStreak}` : "—",
      accent: "warning",
      to: "/profile",
    },
  ];

  const languages = data?.languageBreakdown
    ? Object.entries(data.languageBreakdown)
    : [];

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "ACCEPTED":
        return "badge-success";
      case "WRONG_ANSWER":
      case "WRONG ANSWER":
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
            <h1 className="page-title">Welcome back, {name}</h1>
            <p className="page-subtitle">
              Track XP, climb levels, earn badges, and dominate the leaderboard.
            </p>
          </header>

          <section className="section-card" aria-labelledby="compiler-heading">
            <header className="section-head">
              <h3 id="compiler-heading" className="section-title">Online Compiler</h3>
            </header>
            <div className="section-body">
              <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between">
                <p className="text-muted mb-0" style={{ maxWidth: 520 }}>
                  Free online compiler — write in 10+ languages, run with interactive
                  input, save programs to your account, and download files.
                </p>
                <Link to="/sandbox" className="btn btn-primary">
                  Open Online Compiler
                </Link>
              </div>
            </div>
          </section>

          {loading ? (
            <section className="dashboard-skeleton" aria-busy="true" aria-label="Loading dashboard">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 112, borderRadius: "var(--radius-card)" }} />
              ))}
            </section>
          ) : (
            <>
              <section aria-labelledby="stats-heading" className="stat-section">
                <h2 id="stats-heading" className="visually-hidden">Statistics</h2>
                <div className="stat-grid" role="list">
                  {cards.map((card) => (
                    <Link
                      key={card.title}
                      to={card.to}
                      className={`card card-interactive card-accent-${card.accent}`}
                      role="listitem"
                    >
                      <h6 className="stat-title">{card.title}</h6>
                      <h1 className="stat-value">{card.value}</h1>
                    </Link>
                  ))}
                </div>
              </section>

              {(data?.xpToNextLevel != null || data?.level != null) && (
                <section className="section-card mt-6" aria-labelledby="xp-heading">
                  <header className="section-head">
                    <h3 id="xp-heading" className="section-title">
                      Level {data?.level ?? 1} — {data?.totalXp ?? 0} XP
                    </h3>
                  </header>
                  <div className="section-body">
                    <p className="text-muted mb-3">
                      {data?.xpToNextLevel ?? 0} XP to next level
                    </p>
                    <div
                      className="progress"
                      role="progressbar"
                      aria-valuenow={getProgressPercent()}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="XP progress to next level"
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
                <h2 id="difficulty-heading" className="visually-hidden">Difficulty breakdown</h2>
                <div
                  className="stat-grid"
                  style={{
                    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                  }}
                  role="list"
                >
                  <div className="card card-interactive card-accent-success" role="listitem">
                    <h6 className="stat-title">Easy Solved</h6>
                    <h1 className="stat-value">{data?.easySolved ?? 0}</h1>
                  </div>
                  <div className="card card-interactive card-accent-warning" role="listitem">
                    <h6 className="stat-title">Medium Solved</h6>
                    <h1 className="stat-value">{data?.mediumSolved ?? 0}</h1>
                  </div>
                  <div className="card card-interactive card-accent-error" role="listitem">
                    <h6 className="stat-title">Hard Solved</h6>
                    <h1 className="stat-value">{data?.hardSolved ?? 0}</h1>
                  </div>
                  <div className="card card-interactive card-accent-warning" role="listitem">
                    <h6 className="stat-title">Longest Streak</h6>
                    <h1 className="stat-value">{data?.longestStreak ?? 0}</h1>
                  </div>
                </div>
              </section>

              {data?.badges?.length > 0 && (
                <section className="section-card mt-6" aria-labelledby="badges-heading">
                  <header className="section-head">
                    <h3 id="badges-heading" className="section-title">Badges</h3>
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

              <section className="dashboard-grid" aria-labelledby="activity-heading">
                <h2 id="activity-heading" className="visually-hidden">Activity overview</h2>

                <div className="section-card">
                  <header className="section-head">
                    <h3 id="lang-heading" className="section-title">Language usage</h3>
                  </header>
                  <div className="section-body">
                    {languages.length === 0 ? (
                      <p className="text-muted">No submissions yet.</p>
                    ) : (
                      <ul className="lang-list" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {languages.map(([lang, count]) => (
                          <li
                            key={lang}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "var(--space-3) 0",
                              borderBottom: "1px solid var(--border-subtle)",
                            }}
                          >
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
                    <h3 id="submissions-heading" className="section-title">Recent submissions</h3>
                  </header>
                  <div className="section-body">
                    {!data?.recentSubmissions?.length ? (
                      <p className="text-muted">No recent activity.</p>
                    ) : (
                      <div className="table-wrap">
                        <table className="table align-middle mb-0" role="table">
                          <thead>
                            <tr>
                              <th scope="col">Problem</th>
                              <th scope="col">Language</th>
                              <th scope="col">Status</th>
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
                  <h3 id="actions-heading" className="section-title">Quick actions</h3>
                </header>
                <div className="section-body d-flex gap-3 flex-wrap quick-actions">
                  <Link to="/assessments" className="btn btn-primary">
                    Assessment Arena
                  </Link>
                  <Link to="/sandbox" className="btn btn-secondary">
                    Online Compiler
                  </Link>
                  <Link to="/problems" className="btn btn-secondary">
                    Browse Problems
                  </Link>
                  <Link to="/leaderboard" className="btn btn-secondary">
                    View Leaderboard
                  </Link>
                  <Link to="/profile" className="btn btn-secondary">
                    My Profile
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