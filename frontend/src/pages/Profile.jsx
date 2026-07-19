import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function Profile() {
  const [user, setUser] = useState({});
  const isAdmin =
    (user.role || localStorage.getItem("role") || "").toUpperCase() === "ADMIN";

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await api.get("/profile");
      setUser(response.data.data || {});
    } catch (err) {
      console.log(err);
    }
  };

  // Admin: only account fields (no XP / level / streak / badges)
  const baseRows = [
    { label: "Name", value: user.fullName },
    { label: "Email", value: user.email },
    { label: "Role", value: user.role },
    { label: "Joined", value: user.createdAt },
  ];

  const userOnlyRows = [
    {
      label: "Total XP",
      value: user.totalXp != null ? `${user.totalXp} XP` : "—",
    },
    {
      label: "Level",
      value: user.level != null ? `Level ${user.level}` : "—",
    },
    {
      label: "XP to next level",
      value: user.xpToNextLevel != null ? user.xpToNextLevel : "—",
    },
    {
      label: "Problems solved",
      value: user.problemsSolved != null ? user.problemsSolved : "—",
    },
    {
      label: "Current streak",
      value:
        user.currentStreak != null ? `🔥 ${user.currentStreak} day(s)` : "—",
    },
    {
      label: "Longest streak",
      value: user.longestStreak != null ? `${user.longestStreak} day(s)` : "—",
    },
  ];

  const rows = isAdmin ? baseRows : [...baseRows, ...userOnlyRows];

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">
            {isAdmin
              ? "Your admin account details."
              : "Account details, XP, and badges."}
          </p>

          <div className="section-card" style={{ maxWidth: 640 }}>
            <div className="section-body">
              <div
                className="d-flex align-items-center gap-3 mb-4"
                style={{ padding: "8px 4px" }}
              >
                <div
                  className="top-nav-avatar"
                  style={{
                    width: 64,
                    height: 64,
                    fontSize: "1.4rem",
                    boxShadow: "var(--shadow-out-sm)",
                  }}
                >
                  {(user.fullName || "U").charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="mb-0" style={{ fontWeight: 800 }}>
                    {user.fullName || "—"}
                  </h3>
                  <div className="d-flex gap-2 mt-2" style={{ flexWrap: "wrap" }}>
                    <span className="badge bg-primary">{user.role || "USER"}</span>
                    {!isAdmin && user.level != null && (
                      <span className="badge bg-secondary">Lv {user.level}</span>
                    )}
                    {!isAdmin && user.totalXp != null && (
                      <span className="badge bg-info text-dark">
                        {user.totalXp} XP
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <table className="table">
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <th style={{ width: "40%", color: "var(--text)" }}>
                        {row.label}
                      </th>
                      <td className="fw-bold">{row.value ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {!isAdmin && user.badges?.length > 0 && (
            <div className="section-card mt-4" style={{ maxWidth: 640 }}>
              <div className="section-head">
                <h3>Badges</h3>
              </div>
              <div className="section-body d-flex gap-3" style={{ flexWrap: "wrap" }}>
                {user.badges.map((b) => (
                  <div
                    key={b.badgeCode}
                    className="badge-chip"
                    title={b.description}
                    style={{
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      padding: "12px 16px",
                      minWidth: 160,
                      background: "var(--surface)",
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{b.title}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>
                      {b.description}
                    </div>
                    {b.earnedAt && (
                      <div className="text-muted mt-1" style={{ fontSize: 11 }}>
                        {String(b.earnedAt).slice(0, 10)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
