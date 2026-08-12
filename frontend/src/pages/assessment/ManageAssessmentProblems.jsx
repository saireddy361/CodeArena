import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import AssessmentProblemManager from "../../components/AssessmentProblemManager";
import { assessments } from "../../api/assessmentApi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

export default function ManageAssessmentProblems() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [allProblems, setAllProblems] = useState([]);
  const [linkedProblems, setLinkedProblems] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await assessments.dashboard(id);
      setDetail(res.data?.data);
      setLinkedProblems(res.data?.data?.problems || []);
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to load assessment");
    }
  };

  useEffect(() => {
    load();
    api
      .get("/problems")
      .then((r) => setAllProblems(r.data?.data || r.data || []))
      .catch(() => {});
  }, [id]);

  const info = detail?.info;
  const stats = detail?.hostStats;

  const difficultyDistribution = useMemo(() => {
    const dist = { EASY: 0, MEDIUM: 0, HARD: 0 };
    linkedProblems.forEach((p) => {
      if (dist[p.difficulty] !== undefined) dist[p.difficulty]++;
    });
    return dist;
  }, [linkedProblems]);

  const totalMarks = useMemo(() => {
    return linkedProblems.reduce((sum, p) => sum + (p.points ?? 100), 0);
  }, [linkedProblems]);

  const addLibraryProblems = async (ids) => {
    setBusy(true);
    try {
      await assessments.addProblems(id, {
        problemIds: ids,
        points: ids.map(() => 100),
      });
      notify.success(`Added ${ids.length} problem(s)`);
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Add failed");
      throw e;
    } finally {
      setBusy(false);
    }
  };

  const removeLinkedProblem = async (problemId) => {
    setBusy(true);
    try {
      await assessments.removeProblem(id, problemId);
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Remove failed");
      throw e;
    } finally {
      setBusy(false);
    }
  };

  const reorderLinkedProblems = async (problemIds) => {
    try {
      await assessments.reorderProblems(id, problemIds);
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Reorder failed");
    }
  };

  const addCustomProblem = async (problem) => {
    setBusy(true);
    try {
      await api.post(`/assessments/${id}/problems/custom`, {
        title: problem.title,
        difficulty: problem.difficulty || "EASY",
        points: problem.points,
        description: problem.description,
        inputFormat: problem.inputFormat,
        outputFormat: problem.outputFormat,
        constraints: problem.constraints,
        sampleInput: problem.sampleInput,
        sampleOutput: problem.sampleOutput,
        topics: problem.topics,
        starterCodeJava: problem.starterCodeJava,
        starterCodePython: problem.starterCodePython,
        starterCodeCpp: problem.starterCodeCpp,
        starterCodeC: problem.starterCodeC,
        starterCodeJavascript: problem.starterCodeJavascript,
        hint1: problem.hint1,
        hint2: problem.hint2,
        hint3: problem.hint3,
        editorialExplanation: problem.editorialExplanation,
        editorialAlgorithm: problem.editorialAlgorithm,
        editorialComplexity: problem.editorialComplexity,
        editorialSolution: problem.editorialSolution,
        editorialFailThreshold: problem.editorialFailThreshold ?? 3,
        sampleTests: (problem.sampleTests || []).map((t) => ({
          input: t.input || "",
          expectedOutput: t.expectedOutput || t.output || "",
        })),
        hiddenTests: (problem.hiddenTests || []).map((t) => ({
          input: t.input || "",
          expectedOutput: t.expectedOutput || t.output || "",
        })),
      });
      notify.success(`Custom problem "${problem.title}" added`);
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Create failed");
      throw e;
    } finally {
      setBusy(false);
    }
  };

  const updateCustomProblem = async (problemId, problem) => {
    setBusy(true);
    try {
      await api.put(`/problems/${problemId}`, {
        title: problem.title,
        difficulty: problem.difficulty,
        points: problem.points,
        description: problem.description,
        inputFormat: problem.inputFormat,
        outputFormat: problem.outputFormat,
        constraints: problem.constraints,
        topics: problem.topics,
        starterCodeJava: problem.starterCodeJava,
        starterCodePython: problem.starterCodePython,
        starterCodeCpp: problem.starterCodeCpp,
        starterCodeC: problem.starterCodeC,
        starterCodeJavascript: problem.starterCodeJavascript,
        hint1: problem.hint1,
        hint2: problem.hint2,
        hint3: problem.hint3,
        editorialExplanation: problem.editorialExplanation,
        editorialAlgorithm: problem.editorialAlgorithm,
        editorialComplexity: problem.editorialComplexity,
        editorialSolution: problem.editorialSolution,
        editorialFailThreshold: problem.editorialFailThreshold ?? 3,
        sampleTests: (problem.sampleTests || []).map((t) => ({
          input: t.input || "",
          expectedOutput: t.expectedOutput || t.output || "",
        })),
        hiddenTests: (problem.hiddenTests || []).map((t) => ({
          input: t.input || "",
          expectedOutput: t.expectedOutput || t.output || "",
        })),
      });
      notify.success("Custom problem updated");
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Update failed");
      throw e;
    } finally {
      setBusy(false);
    }
  };

  const loadCustomForEdit = async (problemId) => {
    const res = await api.get(`/problems/${problemId}`);
    return res.data?.data || res.data;
  };

  if (!info) {
    return (
      <>
        <Navbar />
        <div className="page-shell">
          <Sidebar />
          <div className="page-content user-dashboard">
            <div className="asmt-page">
              <p className="text-muted">Loading assessment problems…</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  const statusBadge = {
    DRAFT: "asmt-badge status-DRAFT",
    RUNNING: "asmt-badge status-RUNNING",
    SCHEDULED: "asmt-badge status-RUNNING",
    COMPLETED: "asmt-badge status-COMPLETED",
    CANCELLED: "asmt-badge status-CANCELLED",
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <div className="asmt-page">
            <div className="asmt-page-head">
              <div>
                <h1 className="page-title">Manage problems</h1>
                <p className="page-subtitle">
                  <strong>{info.name}</strong>
                  {info.organizationName && (
                    <> &middot; {info.organizationName}</>
                  )}
                  <> &middot; Code: <strong>{info.publicCode}</strong></>
                </p>
              </div>
              <div className="asmt-page-actions">
                <Link to={`/assessments/${id}/host`} className="btn btn-outline-secondary">
                  Host dashboard
                </Link>
                <Link to={`/assessments/${id}/results`} className="btn btn-outline-secondary">
                  Results
                </Link>
              </div>
            </div>

            <div className="asmt-mp-summary" style={{ gap: "var(--space-5)", marginBottom: "var(--space-6)" }}>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value">{linkedProblems.length}</span>
                <span className="asmt-mp-summary-label">Problems</span>
              </div>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value">{totalMarks}</span>
                <span className="asmt-mp-summary-label">Total marks</span>
              </div>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value asmt-diff-easy" style={{ fontSize: "var(--text-2xl)" }}>
                  {difficultyDistribution.EASY}
                </span>
                <span className="asmt-mp-summary-label">Easy</span>
              </div>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value asmt-diff-medium" style={{ fontSize: "var(--text-2xl)" }}>
                  {difficultyDistribution.MEDIUM}
                </span>
                <span className="asmt-mp-summary-label">Medium</span>
              </div>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value asmt-diff-hard" style={{ fontSize: "var(--text-2xl)" }}>
                  {difficultyDistribution.HARD}
                </span>
                <span className="asmt-mp-summary-label">Hard</span>
              </div>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value">
                  {stats?.totalSubmissions ?? 0}
                </span>
                <span className="asmt-mp-summary-label">Submissions</span>
              </div>
              <div className="asmt-mp-summary-stat" style={{ padding: "var(--space-4) var(--space-6)" }}>
                <span className="asmt-mp-summary-value" style={{ fontSize: "var(--text-sm)" }}>
                  {info.status ? <span className={statusBadge[info.status] || "asmt-badge"}>{info.status}</span> : "—"}
                </span>
                <span className="asmt-mp-summary-label">Status</span>
              </div>
            </div>

            <section className="asmt-form-section" style={{ padding: "var(--space-7) var(--space-6)" }}>
              <AssessmentProblemManager
                libraryProblems={allProblems}
                mode="host"
                assessmentId={id}
                linkedProblems={linkedProblems}
                onAddLibrary={addLibraryProblems}
                onRemoveLinked={removeLinkedProblem}
                onReorderLinked={reorderLinkedProblems}
                onAddCustom={addCustomProblem}
                onUpdateCustom={updateCustomProblem}
                onLoadCustomForEdit={loadCustomForEdit}
                busy={busy}
              />
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
