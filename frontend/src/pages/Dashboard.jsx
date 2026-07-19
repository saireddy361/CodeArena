import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../api/axios";
import "../components/DashboardCard.css";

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
      color: "#f59e0b",
      to: "/leaderboard",
    },
    {
      title: "Level",
      value: data?.level != null ? `Lv ${data.level}` : "—",
      color: "#a78bfa",
      to: "/profile",
    },
    {
      title: "Problems",
      value: data?.problems ?? "—",
      color: "#5b6cfa",
      to: "/problems",
    },
    {
      title: "Solved",
      value: data?.solved ?? "—",
      color: "#2fbf71",
      to: "/submissions",
    },
    {
      title: "Submissions",
      value: data?.submissions ?? "—",
      color: "#e8a838",
      to: "/submissions",
    },
    {
      title: "Accuracy",
      value: data?.accuracy ?? "—",
      color: "#3db8e8",
      to: "/submissions",
    },
    {
      title: "Rank",
      value: data?.rank ? `#${data.rank}` : "—",
      color: "#a78bfa",
      to: "/leaderboard",
    },
    {
      title: "Streak",
      value: data?.currentStreak != null ? `🔥 ${data.currentStreak}` : "—",
      color: "#ef4444",
      to: "/profile",
    },
  ];

  const languages = data?.languageBreakdown
    ? Object.entries(data.languageBreakdown)
    : [];

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <h1 className="page-title">Welcome back, {name} 👋</h1>
          <p className="page-subtitle">
            Track XP, climb levels, earn badges, and climb the leaderboard.
          </p>

          {loading ? (
            <p className="text-muted">Loading dashboard…</p>
          ) : (
            <>
              <div className="stat-grid">
                {cards.map((card) => (
                  <Link
                    key={card.title}
                    to={card.to}
                    className="neu-stat-card"
                    style={{ "--card-accent": card.color }}
                  >
                    <div className="accent-line" />
                    <h6>{card.title}</h6>
                    <h1>{card.value}</h1>
                  </Link>
                ))}
              </div>

              {(data?.xpToNextLevel != null || data?.level != null) && (
                <div className="section-card mt-4">
                  <div className="section-head">
                    <h3>
                      Level {data?.level ?? 1} — {data?.totalXp ?? 0} XP
                    </h3>
                  </div>
                  <div className="section-body">
                    <p className="text-muted mb-2">
                      {data?.xpToNextLevel ?? 0} XP to next level
                    </p>
                    <div
                      style={{
                        height: 10,
                        borderRadius: 999,
                        background: "var(--border)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.min(
                            100,
                            Math.max(
                              8,
                              100 -
                                ((data?.xpToNextLevel ?? 0) /
                                  Math.max(
                                    1,
                                    (data?.totalXp ?? 0) + (data?.xpToNextLevel ?? 1)
                                  )) *
                                  100
                            )
                          )}%`,
                          background: "linear-gradient(90deg, #f59e0b, #a78bfa)",
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div
                className="stat-grid mt-4"
                style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}
              >
                <div className="neu-stat-card" style={{ "--card-accent": "#2fbf71" }}>
                  <div className="accent-line" />
                  <h6>Easy Solved</h6>
                  <h1>{data?.easySolved ?? 0}</h1>
                </div>
                <div className="neu-stat-card" style={{ "--card-accent": "#e8a838" }}>
                  <div className="accent-line" />
                  <h6>Medium Solved</h6>
                  <h1>{data?.mediumSolved ?? 0}</h1>
                </div>
                <div className="neu-stat-card" style={{ "--card-accent": "#e85d5d" }}>
                  <div className="accent-line" />
                  <h6>Hard Solved</h6>
                  <h1>{data?.hardSolved ?? 0}</h1>
                </div>
                <div className="neu-stat-card" style={{ "--card-accent": "#ef4444" }}>
                  <div className="accent-line" />
                  <h6>Longest Streak</h6>
                  <h1>{data?.longestStreak ?? 0}</h1>
                </div>
              </div>

              {data?.badges?.length > 0 && (
                <div className="section-card mt-4">
                  <div className="section-head">
                    <h3>Badges</h3>
                  </div>
                  <div className="section-body d-flex gap-3" style={{ flexWrap: "wrap" }}>
                    {data.badges.map((b) => (
                      <div
                        key={b.badgeCode}
                        className="badge-chip"
                        title={b.description}
                      >
                        <strong>{b.title}</strong>
                        <span className="text-muted" style={{ fontSize: 12 }}>
                          {b.badgeCode}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 16,
                  marginTop: 24,
                }}
              >
                <div className="section-card">
                  <div className="section-head">
                    <h3>Language usage</h3>
                  </div>
                  <div className="section-body">
                    {languages.length === 0 ? (
                      <p className="text-muted">No submissions yet.</p>
                    ) : (
                      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {languages.map(([lang, count]) => (
                          <li
                            key={lang}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              padding: "10px 0",
                              borderBottom: "1px solid var(--border)",
                            }}
                          >
                            <span className="fw-bold">{lang}</span>
                            <span className="badge bg-primary">{count}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="section-card">
                  <div className="section-head">
                    <h3>Recent submissions</h3>
                  </div>
                  <div className="section-body">
                    {!data?.recentSubmissions?.length ? (
                      <p className="text-muted">No recent activity.</p>
                    ) : (
                      <table className="table align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Problem</th>
                            <th>Lang</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.recentSubmissions.map((s) => (
                            <tr key={s.id}>
                              <td className="fw-bold">{s.problem}</td>
                              <td>{s.language}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    s.status === "ACCEPTED"
                                      ? "bg-success"
                                      : s.status === "WRONG_ANSWER"
                                      ? "bg-danger"
                                      : "bg-secondary"
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

              <div className="section-card mt-4">
                <div className="section-head">
                  <h3>Quick actions</h3>
                </div>
                <div
                  className="section-body d-flex gap-3"
                  style={{ flexWrap: "wrap" }}
                >
                  <Link to="/problems" className="btn btn-primary">
                    Browse Problems
                  </Link>
                  <Link to="/leaderboard" className="btn btn-outline-secondary">
                    View Leaderboard
                  </Link>
                  <Link to="/profile" className="btn btn-outline-secondary">
                    My Profile
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
