import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";

function Problems() {
  const { t } = useTranslation();
  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");
  const [topic, setTopic] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  useEffect(() => {
    loadProblems();
  }, []);

  const loadProblems = async () => {
    try {
      const res = await api.get("/problems");
      setProblems(res.data.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  const allTopics = useMemo(() => {
    const set = new Set();
    problems.forEach((p) => {
      if (p.topics) {
        p.topics.split(",").forEach((t) => {
          const v = t.trim();
          if (v) set.add(v);
        });
      }
    });
    return Array.from(set).sort();
  }, [problems]);

  const filtered = useMemo(() => {
    return problems.filter((p) => {
      const q = search.trim().toLowerCase();
      const idStr = p.id != null ? String(p.id) : "";
      const matchesSearch =
        !q ||
        idStr === q ||
        idStr.includes(q) ||
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.topics && p.topics.toLowerCase().includes(q));
      const matchesDiff =
        difficulty === "ALL" || p.difficulty === difficulty;
      const matchesTopic =
        topic === "ALL" ||
        (p.topics &&
          p.topics
            .split(",")
            .map((t) => t.trim())
            .includes(topic));
      const matchesStatus =
        status === "ALL" ||
        (status === "SOLVED" && p.solved) ||
        (status === "UNSOLVED" && !p.solved);
      return matchesSearch && matchesDiff && matchesTopic && matchesStatus;
    });
  }, [problems, search, difficulty, topic, status]);

  const difficultyClass = (d) => {
    if (d === "EASY") return "badge badge-easy";
    if (d === "MEDIUM") return "badge badge-medium";
    return "badge badge-hard";
  };

  return (
    <>
      <Navbar />
      <div className="page-shell page-shell-fixed">
        <Sidebar />
        <div className="page-content problems-page">
          <div className="problems-page-header page-header">
            <h1 className="page-title">{t("problems.title")}</h1>
            <p className="page-subtitle">{t("problems.subtitle")}</p>

            <div className="problems-filters">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder={t("problems.search_placeholder")}
              />
              <FilterBar
                value={difficulty}
                onChange={setDifficulty}
                options={[
                  { value: "ALL", label: t("admin.all_difficulties") },
                  { value: "EASY", label: t("problems.easy") },
                  { value: "MEDIUM", label: t("problems.medium") },
                  { value: "HARD", label: t("problems.hard") },
                ]}
              />
              <FilterBar
                value={topic}
                onChange={setTopic}
                options={[
                  { value: "ALL", label: t("admin.all_topics") },
                  ...allTopics.map((t) => ({ value: t, label: t })),
                ]}
              />
              <FilterBar
                value={status}
                onChange={setStatus}
                options={[
                  { value: "ALL", label: t("admin.all_statuses") },
                  { value: "SOLVED", label: t("problems.solved") },
                  { value: "UNSOLVED", label: t("problems.unsolved") },
                ]}
              />
            </div>
          </div>

          <div className="problems-table-shell section-card">
            <div className="problems-table-scroll">
              <table className="table table-hover align-middle problems-table">
                <thead>
                  <tr>
                    <th>{t("problems.id_col")}</th>
                    <th>{t("problems.title_col")}</th>
                    <th>{t("problems.difficulty")}</th>
                    <th>{t("problems.xp")}</th>
                    <th>{t("problems.topics")}</th>
                    <th>{t("problems.acceptance")}</th>
                    <th>{t("problems.status")}</th>
                    <th>{t("problems.action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((problem) => (
                    <tr key={problem.id}>
                      <td>{problem.id}</td>
                      <td className="fw-bold">{problem.title}</td>
                      <td>
                        <span className={difficultyClass(problem.difficulty)}>
                          {problem.difficulty}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-info">
                          {problem.points ?? "—"} XP
                        </span>
                      </td>
                      <td>
                        {problem.topics ? (
                          problem.topics.split(",").map((t) => (
                            <span
                              key={t}
                              className="badge badge-muted"
                              style={{ marginRight: 4 }}
                            >
                              {t.trim()}
                            </span>
                          ))
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        {problem.acceptanceRate != null
                          ? `${problem.acceptanceRate}%`
                          : "—"}
                      </td>
                      <td>
                        {problem.solved ? (
                          <span className="badge badge-success">{t("problems.solved")}</span>
                        ) : (
                          <span className="badge badge-muted">{t("problems.todo")}</span>
                        )}
                      </td>
                      <td>
                        <Link
                          to={`/problems/${problem.id}`}
                          className="btn btn-primary btn-sm"
                        >
                          {t("problems.solve")}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <p className="text-center text-muted mt-3 mb-3">
                  {t("problems.no_match")}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Problems;
