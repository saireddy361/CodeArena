import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import { assessments } from "../../api/assessmentApi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

const FILTERS = ["ALL", "QUALIFIED", "REJECTED", "SHORTLISTED", "PENDING"];

const STATUS_CONFIG = {
  QUALIFIED: { label: "Qualified", cls: "badge badge-success" },
  REJECTED: { label: "Rejected", cls: "badge badge-error" },
  SHORTLISTED: { label: "Shortlisted", cls: "badge badge-primary" },
  PENDING: { label: "Pending", cls: "badge badge-warning" },
  ACCEPTED: { label: "Accepted", cls: "badge badge-success" },
  SUBMITTED: { label: "Submitted", cls: "badge badge-info" },
  DISQUALIFIED: { label: "Disqualified", cls: "badge badge-error" },
  IN_PROGRESS: { label: "In Progress", cls: "badge badge-warning" },
};

function getStatusStyle(status) {
  return STATUS_CONFIG[status] || { label: status || "—", cls: "badge badge-muted" };
}

function formatTime(seconds) {
  if (seconds == null) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function ResultsDashboard() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [problems, setProblems] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState(() => new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [shortlisting, setShortlisting] = useState(false);
  const [expanded, setExpanded] = useState(() => new Set());
  const [showConfirmShortlist, setShowConfirmShortlist] = useState(false);

  const load = useCallback(async () => {
    const [res, problemsRes] = await Promise.all([
      assessments.results(id, filter),
      api.get("/problems").catch(() => ({ data: { data: [] } })),
    ]);
    const data = res.data?.data || [];
    setParticipants(data);
    const probs = problemsRes.data?.data || problemsRes.data || [];
    setProblems(probs);
  }, [id, filter]);

  useEffect(() => {
    load().catch((e) =>
      notify.error(e.response?.data?.message || "Failed to load results")
    );
    api
      .get(`/assessments/${id}`)
      .then((r) => setDetail(r.data?.data?.info || r.data?.data))
      .catch(() => {});
  }, [load, id]);

  const analytics = useMemo(() => {
    const total = participants.length;
    const qualified = participants.filter((p) => p.status === "SUBMITTED" || p.status === "ACCEPTED").length;
    const rejected = participants.filter((p) => p.status === "DISQUALIFIED" || p.status === "REJECTED").length;
    const shortlisted = participants.filter((p) => p.shortlisted).length;
    const pending = total - qualified - rejected;
    const avgScore = total > 0 ? participants.reduce((s, p) => s + (p.score ?? 0), 0) / total : 0;
    const avgTime = total > 0 ? participants.reduce((s, p) => s + (p.totalRuntime ?? 0), 0) / total : 0;
    const highestScore = total > 0 ? Math.max(...participants.map((p) => p.score ?? 0)) : 0;
    return { total, qualified, rejected, shortlisted, pending, avgScore, avgTime, highestScore };
  }, [participants]);

  const toggleSelect = (pid) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return next;
    });
    setSelectAll(false);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelected(new Set());
      setSelectAll(false);
    } else {
      setSelected(new Set(participants.map((p) => p.id)));
      setSelectAll(true);
    }
  };

  const toggleExpand = (pid) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return next;
    });
  };

  const doShortlist = async () => {
    if (selected.size === 0) {
      notify.error("Select at least one candidate");
      return;
    }
    try {
      setShortlisting(true);
      const res = await assessments.shortlist(id, Array.from(selected));
      const result = res.data?.data;
      notify.success(
        result.emailsSent > 0
          ? `${result.shortlisted} shortlisted, ${result.emailsSent} emailed`
          : `${result.shortlisted} shortlisted`
      );
      if (result.failedEmails?.length) {
        notify.error(`Failed to email: ${result.failedEmails.join(", ")}`);
      }
      setSelected(new Set());
      setSelectAll(false);
      setShowConfirmShortlist(false);
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Shortlist failed");
    } finally {
      setShortlisting(false);
    }
  };

  const info = detail;
  const hasSelected = selected.size > 0;

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <div className="asmt-page">
            <div className="asmt-page-head">
              <div>
                <h1 className="page-title">Recruitment Hub</h1>
                {info && (
                  <p className="page-subtitle" style={{ marginBottom: 0 }}>
                    {info.name}
                    {info.organizationName ? ` · ${info.organizationName}` : ""}
                    {" · "}
                    <Link to={`/assessments/${id}/host`} style={{ color: "var(--primary)" }}>
                      Host dashboard →
                    </Link>
                  </p>
                )}
              </div>
              <div className="asmt-page-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!hasSelected || shortlisting}
                  onClick={() => setShowConfirmShortlist(true)}
                >
                  {shortlisting ? "Shortlisting…" : `Shortlist selected (${selected.size})`}
                </button>
              </div>
            </div>

            {/* Analytics cards */}
            <div className="asmt-recruit-cards">
              <div className="asmt-recruit-card card-accent-primary">
                <div className="asmt-recruit-card-icon">👥</div>
                <span className="asmt-recruit-card-label">Total Candidates</span>
                <span className="asmt-recruit-card-value">{analytics.total}</span>
              </div>
              <div className="asmt-recruit-card card-accent-success">
                <div className="asmt-recruit-card-icon">✅</div>
                <span className="asmt-recruit-card-label">Qualified</span>
                <span className="asmt-recruit-card-value">{analytics.qualified}</span>
              </div>
              <div className="asmt-recruit-card card-accent-error">
                <div className="asmt-recruit-card-icon">❌</div>
                <span className="asmt-recruit-card-label">Rejected</span>
                <span className="asmt-recruit-card-value">{analytics.rejected}</span>
              </div>
              <div className="asmt-recruit-card card-accent-primary">
                <div className="asmt-recruit-card-icon">⭐</div>
                <span className="asmt-recruit-card-label">Shortlisted</span>
                <span className="asmt-recruit-card-value">{analytics.shortlisted}</span>
              </div>
              <div className="asmt-recruit-card card-accent-warning">
                <div className="asmt-recruit-card-icon">📊</div>
                <span className="asmt-recruit-card-label">Avg Score</span>
                <span className="asmt-recruit-card-value">{analytics.avgScore.toFixed(1)}</span>
              </div>
              <div className="asmt-recruit-card card-accent-info">
                <div className="asmt-recruit-card-icon">⏱️</div>
                <span className="asmt-recruit-card-label">Avg Time</span>
                <span className="asmt-recruit-card-value">{formatTime(analytics.avgTime)}</span>
              </div>
              <div className="asmt-recruit-card card-accent-primary">
                <div className="asmt-recruit-card-icon">🏆</div>
                <span className="asmt-recruit-card-label">Highest Score</span>
                <span className="asmt-recruit-card-value">{analytics.highestScore}</span>
              </div>
            </div>

            {/* Filters */}
            <div className="asmt-recruit-filters">
              <div className="asmt-recruit-filters-inner">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-outline-secondary"}`}
                    onClick={() => {
                      setFilter(f);
                      setSelected(new Set());
                      setSelectAll(false);
                    }}
                  >
                    {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <span className="asmt-recruit-count">{participants.length} candidate{participants.length !== 1 ? "s" : ""}</span>
            </div>

            {/* Results table */}
            <div className="asmt-table-wrap asmt-recruit-table">
              <table className="asmt-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>
                      <input type="checkbox" checked={selectAll && participants.length > 0} onChange={toggleSelectAll} disabled={!participants.length} />
                    </th>
                    <th>Rank</th>
                    <th>Candidate</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                    <th>Language</th>
                    <th>Time Taken</th>
                    <th>Solved</th>
                    <th>Status</th>
                    <th style={{ width: 32 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {participants.length === 0 && (
                    <tr>
                      <td colSpan={10} style={{ padding: 0 }}>
                        <div className="asmt-empty" style={{ border: "none", borderRadius: 0, padding: "var(--space-10) var(--space-5)" }}>
                          <div className="asmt-empty-icon">👥</div>
                          <h3 className="asmt-empty-title">No Candidates Yet</h3>
                          <p className="asmt-empty-text">
                            Invite candidates using the assessment code to see them appear here.
                          </p>
                          <Link to={`/assessments/${id}/host`} className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
                            Invite participants
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )}
                  {participants.map((p) => {
                    const st = getStatusStyle(p.shortlisted ? "SHORTLISTED" : p.status);
                    const isExpanded = expanded.has(p.id);
                    return (
                      <tr key={p.id} className={isExpanded ? "asmt-results-expanded-row" : ""}>
                        <td>
                          <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelect(p.id)} />
                        </td>
                        <td className="asmt-results-rank">{p.rank}</td>
                        <td>
                          <div className="asmt-results-name">{p.fullName || "—"}</div>
                          <div className="asmt-results-email">{p.email}</div>
                        </td>
                        <td className="asmt-results-num">{p.score ?? 0}</td>
                        <td className="asmt-results-num">
                          {p.acceptancePercent != null ? `${p.acceptancePercent.toFixed(1)}%` : "—"}
                        </td>
                        <td className="asmt-results-num">{p.language || "—"}</td>
                        <td className="asmt-results-num">{formatTime(p.totalRuntime)}</td>
                        <td className="asmt-results-num">{p.solvedCount ?? 0}/{p.problemResults?.length ?? 0}</td>
                        <td>
                          <span className={st.cls}>{st.label}</span>
                          {p.shortlisted && p.shortlistedAt && (
                            <div className="asmt-results-date">{new Date(p.shortlistedAt).toLocaleDateString()}</div>
                          )}
                        </td>
                        <td>
                          {(p.problemResults?.length ?? 0) > 0 && (
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              style={{ minWidth: 28, height: 28, padding: 0 }}
                              onClick={() => toggleExpand(p.id)}
                              title={isExpanded ? "Collapse" : "Expand problems"}
                            >
                              {isExpanded ? "−" : "+"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Expanded problem details */}
            {participants.filter((p) => expanded.has(p.id)).map((p) => (
              <section key={p.id} className="asmt-form-section asmt-recruit-problems">
                <h2 style={{ fontSize: "0.95rem", marginBottom: 10 }}>
                  {p.fullName || p.email} — Problem performance
                </h2>
                <div className="asmt-table-wrap">
                  <table className="asmt-table">
                    <thead>
                      <tr>
                        <th>Problem</th>
                        <th>Difficulty</th>
                        <th>Points</th>
                        <th>Status</th>
                        <th>Passed</th>
                        <th>Attempts</th>
                        <th>Solved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(p.problemResults || []).map((pr) => {
                        const pst = getStatusStyle(pr.bestStatus);
                        return (
                          <tr key={pr.problemId}>
                            <td className="asmt-results-name">{pr.title}</td>
                            <td>
                              <span className={`asmt-diff asmt-diff-${(pr.difficulty || "easy").toLowerCase()}`}>
                                {pr.difficulty || "—"}
                              </span>
                            </td>
                            <td className="asmt-results-num">{pr.points ?? "—"}</td>
                            <td>
                              <span className={pst.cls}>{pst.label}</span>
                            </td>
                            <td className="asmt-results-num">
                              {pr.total != null && pr.total > 0 ? `${pr.passed ?? 0}/${pr.total}` : pr.passed != null ? String(pr.passed) : "—"}
                            </td>
                            <td className="asmt-results-num">{pr.attempts ?? 0}</td>
                            <td>
                              {pr.solved ? (
                                <span style={{ color: "var(--color-accent)", fontWeight: 700 }}>Yes</span>
                              ) : (
                                <span style={{ color: "var(--text-muted)" }}>No</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>

      <ConfirmModal
        show={showConfirmShortlist}
        title="Shortlist candidates"
        message={
          <div>
            <p>Shortlist <strong>{selected.size}</strong> candidate(s)? A congratulations email will be sent to each.</p>
            <div className="asmt-email-preview">
              <div className="asmt-email-preview-header">Email preview</div>
              <div className="asmt-email-preview-body">
                <p><strong>Subject:</strong> Congratulations — You've Been Shortlisted!</p>
                <p>Congratulations,</p>
                <p>You have successfully qualified in the assessment. You have been shortlisted for the next interview round. Our recruitment team will contact you shortly.</p>
                <p>Regards,<br />CodeArena Hiring Team</p>
              </div>
            </div>
          </div>
        }
        confirmLabel="Shortlist & send email"
        confirmVariant="primary"
        onConfirm={doShortlist}
        onCancel={() => setShowConfirmShortlist(false)}
      />
    </>
  );
}
