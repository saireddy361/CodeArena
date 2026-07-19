import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";

function Problems() {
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
    if (d === "EASY") return "badge bg-success";
    if (d === "MEDIUM") return "badge bg-warning text-dark";
    return "badge bg-danger";
  };

  return (
    <>
      <Navbar />
      <div className="page-shell page-shell-fixed">
        <Sidebar />
        <div className="page-content problems-page">
          <div className="problems-page-header">
            <h1 className="page-title">Programming Problems</h1>
            <p className="page-subtitle">
              Search by ID, title, or topic. Filter by difficulty and status.
            </p>

            <div className="problems-filters">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search by ID, title, or topic..."
              />
              <FilterBar
                value={difficulty}
                onChange={setDifficulty}
                options={[
                  { value: "ALL", label: "All Difficulty" },
                  { value: "EASY", label: "Easy" },
                  { value: "MEDIUM", label: "Medium" },
                  { value: "HARD", label: "Hard" },
                ]}
              />
              <FilterBar
                value={topic}
                onChange={setTopic}
                options={[
                  { value: "ALL", label: "All Topics" },
                  ...allTopics.map((t) => ({ value: t, label: t })),
                ]}
              />
              <FilterBar
                value={status}
                onChange={setStatus}
                options={[
                  { value: "ALL", label: "All Status" },
                  { value: "SOLVED", label: "Solved" },
                  { value: "UNSOLVED", label: "Unsolved" },
                ]}
              />
            </div>
          </div>

          <div className="problems-table-shell section-card">
            <div className="problems-table-scroll">
              <table className="table table-hover align-middle problems-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Difficulty</th>
                    <th>XP</th>
                    <th>Topics</th>
                    <th>Acceptance</th>
                    <th>Status</th>
                    <th>Action</th>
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
                        <span className="badge bg-info text-dark">
                          {problem.points ?? "—"} XP
                        </span>
                      </td>
                      <td>
                        {problem.topics ? (
                          problem.topics.split(",").map((t) => (
                            <span
                              key={t}
                              className="badge bg-secondary"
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
                          <span className="badge bg-success">Solved</span>
                        ) : (
                          <span className="badge bg-secondary">Todo</span>
                        )}
                      </td>
                      <td>
                        <Link
                          to={`/problems/${problem.id}`}
                          className="btn btn-primary btn-sm"
                        >
                          Solve
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <p className="text-center text-muted mt-3 mb-3">
                  No problems match.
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
