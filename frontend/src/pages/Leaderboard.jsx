import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

const TYPES = [
  { value: "global", label: "🌍 Global" },
  { value: "weekly", label: "📅 Weekly" },
  { value: "language", label: "💻 Language" },
];

const RANK_BY = [
  { value: "xp", label: "Total XP" },
  { value: "acceptance", label: "Acceptance Rate" },
  { value: "runtime", label: "Fastest Runtime" },
];

const LANGUAGES = ["Java", "Python", "C++", "C", "JavaScript"];

export default function Leaderboard() {
  const [leaders, setLeaders] = useState([]);
  const [type, setType] = useState("global");
  const [rankBy, setRankBy] = useState("xp");
  const [language, setLanguage] = useState("Java");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [type, rankBy, language]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const params = { type, rankBy };
      if (type === "language") {
        params.language = language;
      }
      const response = await api.get("/leaderboard", { params });
      setLeaders(response.data.data || []);
    } catch (err) {
      console.log(err);
      setLeaders([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <h1 className="page-title">🏆 Leaderboard</h1>
          <p className="page-subtitle">
            Global, weekly, and language boards — rank by XP, accuracy, or speed.
          </p>

          <div
            className="d-flex gap-3 mb-4"
            style={{ flexWrap: "wrap", alignItems: "center" }}
          >
            <div className="d-flex gap-2">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  className={`btn btn-sm ${
                    type === t.value ? "btn-primary" : "btn-outline-secondary"
                  }`}
                  onClick={() => setType(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: 160 }}
              value={rankBy}
              onChange={(e) => setRankBy(e.target.value)}
            >
              {RANK_BY.map((r) => (
                <option key={r.value} value={r.value}>
                  Rank by: {r.label}
                </option>
              ))}
            </select>

            {type === "language" && (
              <select
                className="form-select form-select-sm"
                style={{ width: "auto", minWidth: 140 }}
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="section-card">
            <div className="section-body">
              {loading ? (
                <p className="text-muted text-center">Loading…</p>
              ) : (
                <table className="table table-hover text-center align-middle">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Name</th>
                      <th>XP</th>
                      <th>Level</th>
                      <th>Solved</th>
                      <th>Submissions</th>
                      <th>Accuracy</th>
                      <th>Avg Runtime</th>
                      <th>Streak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaders.map((user, index) => (
                      <tr key={user.userId ?? index}>
                        <td>
                          <span className="badge bg-primary">
                            #{user.rank ?? index + 1}
                          </span>
                        </td>
                        <td className="fw-bold">{user.fullName}</td>
                        <td>
                          <span className="badge bg-info text-dark">
                            {user.totalXp ?? 0}
                          </span>
                        </td>
                        <td>{user.level ?? 1}</td>
                        <td>{user.solved}</td>
                        <td>{user.totalSubmissions ?? "—"}</td>
                        <td>
                          {user.accuracy != null
                            ? `${Number(user.accuracy).toFixed(1)}%`
                            : "—"}
                        </td>
                        <td>
                          {user.avgRuntime != null
                            ? `${Number(user.avgRuntime).toFixed(3)}s`
                            : "—"}
                        </td>
                        <td>
                          {user.currentStreak
                            ? `🔥 ${user.currentStreak}`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {!loading && leaders.length === 0 && (
                <h5 className="text-center text-secondary mt-3">
                  No rankings yet for this view.
                </h5>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
