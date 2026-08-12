import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

const TYPES = [
  { value: "global", labelKey: "leaderboard.type_global" },
  { value: "weekly", labelKey: "leaderboard.type_weekly" },
  { value: "language", labelKey: "leaderboard.type_language" },
];

const RANK_BY = [
  { value: "xp", labelKey: "leaderboard.rank_xp" },
  { value: "acceptance", labelKey: "leaderboard.rank_acceptance" },
  { value: "runtime", labelKey: "leaderboard.rank_runtime" },
];

const LANGUAGES = ["Java", "Python", "C++", "C", "JavaScript"];

export default function Leaderboard() {
  const { t } = useTranslation();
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
          <header className="page-header">
            <h1 className="page-title">{t("leaderboard.title")}</h1>
            <p className="page-subtitle">
              {t("leaderboard.subtitle")}
            </p>
          </header>

          <div className="page-toolbar leaderboard-filters">
            <div className="d-flex gap-2 flex-wrap">
              {TYPES.map((tb) => (
                <button
                  key={tb.value}
                  type="button"
                  className={`btn btn-sm ${
                    type === tb.value ? "btn-primary" : "btn-outline-secondary"
                  }`}
                  onClick={() => setType(tb.value)}
                >
                  {t(tb.labelKey)}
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
                  {t("leaderboard.rank_by", { label: t(r.labelKey) })}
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

          <div className="section-card table-wrap">
            {loading ? (
              <p className="text-muted text-center" style={{ padding: "var(--space-8)" }}>
                {t("leaderboard.loading")}
              </p>
            ) : (
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>{t("leaderboard.col_rank")}</th>
                    <th>{t("leaderboard.col_name")}</th>
                    <th>{t("leaderboard.col_xp")}</th>
                    <th>{t("leaderboard.col_level")}</th>
                    <th>{t("leaderboard.col_solved")}</th>
                    <th>{t("leaderboard.col_submissions")}</th>
                    <th>{t("leaderboard.col_accuracy")}</th>
                    <th>{t("leaderboard.col_avg_runtime")}</th>
                    <th>{t("leaderboard.col_streak")}</th>
                  </tr>
                </thead>
                <tbody>
                  {leaders.map((user, index) => (
                    <tr key={user.userId ?? index}>
                      <td>
                        <span className="badge badge-primary">
                          #{user.rank ?? index + 1}
                        </span>
                      </td>
                      <td className="fw-bold">{user.fullName}</td>
                      <td>
                        <span className="badge badge-info">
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
              <div className="empty-state">
                <h3>{t("leaderboard.empty_title")}</h3>
                <p>{t("leaderboard.empty_desc")}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
