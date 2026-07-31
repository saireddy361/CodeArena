import { useEffect, useState, useMemo } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";
import ProblemModal from "../components/ProblemModal";
import ConfirmModal from "../components/ConfirmModal";
import { notify } from "../utils/notify";

const PAGE_SIZES = [10, 25, 50, 100];
const TOPICS_LIST = [
  "ALL", "array", "string", "linked list", "tree", "graph", "dp", "recursion",
  "sorting", "searching", "math", "greedy", "stack", "queue", "hash",
  "java", "python", "cpp", "sql", "oop", "basics",
];

export default function ManageProblems() {
  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("ALL");
  const [topicFilter, setTopicFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("TITLE");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [showModal, setShowModal] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => { loadProblems(); }, []);

  const loadProblems = async () => {
    try {
      const res = await api.get("/admin/problems");
      setProblems(res.data.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  const saveProblem = async (problem) => {
    try {
      if (selectedProblem) {
        await api.put(`/admin/problems/${selectedProblem.id}`, problem);
        notify.success("Problem Updated Successfully");
      } else {
        await api.post("/admin/problems", problem);
        notify.success("Problem Added Successfully");
      }
      setShowModal(false);
      loadProblems();
    } catch (err) {
      notify.error("Failed to save problem");
    }
  };

  const editProblem = async (problem) => {
    try {
      const res = await api.get(`/admin/problems/${problem.id}/testcases`);
      setSelectedProblem({
        ...problem,
        sampleTests: res.data.data.sampleTests || [],
        hiddenTests: res.data.data.hiddenTests || [],
      });
      setShowModal(true);
    } catch (err) {
      notify.error("Failed to load test cases");
    }
  };

  const filteredProblems = useMemo(() => {
    return [...problems]
      .filter((p) => {
        const q = search.trim().toLowerCase();
        const idStr = p.id != null ? String(p.id) : "";
        const topics = (p.topics || "").toLowerCase();
        const matchesSearch = !q || idStr === q || idStr.includes(q) ||
          (p.title && p.title.toLowerCase().includes(q)) ||
          topics.includes(q);
        const matchesDifficulty = difficultyFilter === "ALL" || p.difficulty === difficultyFilter;
        const matchesTopic = topicFilter === "ALL" || topics.includes(topicFilter);
        return matchesSearch && matchesDifficulty && matchesTopic;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "TITLE": return a.title?.localeCompare(b.title);
          case "TITLE_DESC": return b.title?.localeCompare(a.title);
          case "EASY_HARD": {
            const o = { EASY: 1, MEDIUM: 2, HARD: 3 };
            return (o[a.difficulty] || 0) - (o[b.difficulty] || 0);
          }
          case "HARD_EASY": {
            const o = { EASY: 1, MEDIUM: 2, HARD: 3 };
            return (o[b.difficulty] || 0) - (o[a.difficulty] || 0);
          }
          case "POINTS_ASC": return (a.points || 0) - (b.points || 0);
          case "POINTS_DESC": return (b.points || 0) - (a.points || 0);
          default: return 0;
        }
      });
  }, [problems, search, difficultyFilter, topicFilter, sortBy]);

  const paginated = filteredProblems.slice((page - 1) * pageSize, page * pageSize);

  const confirmDelete = async () => {
    try {
      await api.delete(`/admin/problems/${deleteId}`);
      setShowDeleteModal(false);
      notify.success("Problem deleted");
      loadProblems();
    } catch (err) {
      notify.error("Failed to delete problem");
    }
  };

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">Manage Problems</h1>
        <p className="page-subtitle">
          Search, filter, and maintain the problem catalog ({problems.length} total).
        </p>
      </header>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by ID, title, or topic..." />
        <div className="d-flex gap-3 flex-wrap">
          <FilterBar value={difficultyFilter} onChange={(v) => { setDifficultyFilter(v); setPage(1); }} options={[
            { value: "ALL", label: "All Difficulty" },
            { value: "EASY", label: "Easy" },
            { value: "MEDIUM", label: "Medium" },
            { value: "HARD", label: "Hard" },
          ]} />
          <FilterBar value={topicFilter} onChange={(v) => { setTopicFilter(v); setPage(1); }} options={TOPICS_LIST.map(t => ({ value: t, label: t === "ALL" ? "All Topics" : t.charAt(0).toUpperCase() + t.slice(1) }))} />
          <FilterBar value={sortBy} onChange={setSortBy} options={[
            { value: "TITLE", label: "Title A-Z" },
            { value: "TITLE_DESC", label: "Title Z-A" },
            { value: "EASY_HARD", label: "Easy → Hard" },
            { value: "HARD_EASY", label: "Hard → Easy" },
            { value: "POINTS_ASC", label: "Points ↑" },
            { value: "POINTS_DESC", label: "Points ↓" },
          ]} />
          <button type="button" className="btn btn-success" onClick={() => { setSelectedProblem(null); setShowModal(true); }}>
            + Add Problem
          </button>
        </div>
      </div>

      <DataTable columns={["ID", "Title", "Topics", "Difficulty", "Points", "Actions"]}>
        {paginated.map((problem) => (
          <tr key={problem.id}>
            <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>{problem.id}</td>
            <td className="fw-bold">{problem.title}</td>
            <td style={{ fontSize: "0.8rem" }}>
              {problem.topics ? problem.topics.split(",").slice(0, 3).map((t, j) => (
                <span key={j} className="asmt-mp-tag" style={{ marginRight: 4, fontSize: "0.7rem" }}>{t.trim()}</span>
              )) : <span className="text-muted">—</span>}
              {(problem.topics || "").split(",").length > 3 && <span className="text-muted" style={{ fontSize: "0.7rem" }}>+{problem.topics.split(",").length - 3}</span>}
            </td>
            <td>
              <span className={`badge ${problem.difficulty === "EASY" ? "badge-success" : problem.difficulty === "MEDIUM" ? "badge-warning" : "badge-error"}`}>
                {problem.difficulty}
              </span>
            </td>
            <td className="fw-bold" style={{ fontFamily: "var(--font-mono)" }}>{problem.points ?? "—"}</td>
            <td>
              <div className="quick-actions">
                <button className="btn btn-primary btn-sm" onClick={() => editProblem(problem)}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => { setDeleteId(problem.id); setShowDeleteModal(true); }}>Delete</button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      {filteredProblems.length > pageSize && (
        <div className="asmt-admin-pagination">
          <div className="asmt-admin-pagination-info">
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredProblems.length)} of {filteredProblems.length}
          </div>
          <div className="asmt-admin-pagination-actions">
            <select className="form-select form-select-sm" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {PAGE_SIZES.map(s => <option key={s} value={s}>{s} per page</option>)}
            </select>
            <button className="btn btn-outline-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <button className="btn btn-outline-secondary btn-sm" disabled={page * pageSize >= filteredProblems.length} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}

      <ProblemModal show={showModal} onClose={() => setShowModal(false)} onSave={saveProblem} initialData={selectedProblem} />
      <ConfirmModal show={showDeleteModal} title="Delete Problem" message="Are you sure you want to delete this problem?" onConfirm={confirmDelete} onCancel={() => setShowDeleteModal(false)} />
    </Layout>
  );
}
