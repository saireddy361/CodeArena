import { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
        notify.success(t("admin_page.problem_updated"));
      } else {
        await api.post("/admin/problems", problem);
        notify.success(t("admin_page.problem_added"));
      }
      setShowModal(false);
      loadProblems();
    } catch (err) {
      notify.error(t("admin_page.failed_save_problem"));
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
      notify.error(t("admin_page.failed_load_tests"));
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
      notify.success(t("admin_page.problem_deleted"));
      loadProblems();
    } catch (err) {
      notify.error(t("admin_page.failed_delete_problem"));
    }
  };

  const difficultyLabel = (difficulty) => {
    if (difficulty === "EASY") return t("problems.easy");
    if (difficulty === "MEDIUM") return t("problems.medium");
    return t("problems.hard");
  };

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">{t("admin_page.manage_problems_title")}</h1>
        <p className="page-subtitle">
          {t("admin_page.manage_problems_subtitle", { count: problems.length })}
        </p>
      </header>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t("admin_page.search_problems")} />
        <div className="d-flex gap-3 flex-wrap">
          <FilterBar value={difficultyFilter} onChange={(v) => { setDifficultyFilter(v); setPage(1); }} options={[
            { value: "ALL", label: t("admin_page.all_difficulty") },
            { value: "EASY", label: t("problems.easy") },
            { value: "MEDIUM", label: t("problems.medium") },
            { value: "HARD", label: t("problems.hard") },
          ]} />
          <FilterBar value={topicFilter} onChange={(v) => { setTopicFilter(v); setPage(1); }} options={TOPICS_LIST.map(topic => ({ value: topic, label: topic === "ALL" ? t("admin_page.all_topics") : topic.charAt(0).toUpperCase() + topic.slice(1) }))} />
          <FilterBar value={sortBy} onChange={setSortBy} options={[
            { value: "TITLE", label: t("admin_page.title_az") },
            { value: "TITLE_DESC", label: t("admin_page.title_za") },
            { value: "EASY_HARD", label: t("admin_page.easy_hard") },
            { value: "HARD_EASY", label: t("admin_page.hard_easy") },
            { value: "POINTS_ASC", label: t("admin_page.points_asc") },
            { value: "POINTS_DESC", label: t("admin_page.points_desc") },
          ]} />
          <button type="button" className="btn btn-success" onClick={() => { setSelectedProblem(null); setShowModal(true); }}>
            {t("admin_page.add_problem")}
          </button>
        </div>
      </div>

      <DataTable columns={[t("admin_page.col_id"), t("admin_page.col_title"), t("admin_page.col_topics"), t("admin_page.col_difficulty"), t("admin_page.col_points"), t("admin_page.col_actions")]}>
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
                {difficultyLabel(problem.difficulty)}
              </span>
            </td>
            <td className="fw-bold" style={{ fontFamily: "var(--font-mono)" }}>{problem.points ?? "—"}</td>
            <td>
              <div className="quick-actions">
                <button className="btn btn-primary btn-sm" onClick={() => editProblem(problem)}>{t("common.edit")}</button>
                <button className="btn btn-danger btn-sm" onClick={() => { setDeleteId(problem.id); setShowDeleteModal(true); }}>{t("common.delete")}</button>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      {filteredProblems.length > pageSize && (
        <div className="asmt-admin-pagination">
          <div className="asmt-admin-pagination-info">
            {t("admin_page.showing", {
              start: (page - 1) * pageSize + 1,
              end: Math.min(page * pageSize, filteredProblems.length),
              total: filteredProblems.length,
            })}
          </div>
          <div className="asmt-admin-pagination-actions">
            <select className="form-select form-select-sm" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {PAGE_SIZES.map(s => <option key={s} value={s}>{t("admin_page.per_page", { count: s })}</option>)}
            </select>
            <button className="btn btn-outline-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>{t("admin_page.prev")}</button>
            <button className="btn btn-outline-secondary btn-sm" disabled={page * pageSize >= filteredProblems.length} onClick={() => setPage(p => p + 1)}>{t("admin_page.next")}</button>
          </div>
        </div>
      )}

      <ProblemModal show={showModal} onClose={() => setShowModal(false)} onSave={saveProblem} initialData={selectedProblem} />
      <ConfirmModal show={showDeleteModal} title={t("admin_page.delete_problem")} message={t("admin_page.delete_problem_msg")} onConfirm={confirmDelete} onCancel={() => setShowDeleteModal(false)} />
    </Layout>
  );
}
