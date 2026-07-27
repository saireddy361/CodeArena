import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import { assessments } from "../../api/assessmentApi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

export default function HostDashboard() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [emails, setEmails] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [problemId, setProblemId] = useState("");
  const [allProblems, setAllProblems] = useState([]);
  const [winners, setWinners] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [showEndModal, setShowEndModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);

  const load = useCallback(async () => {
    const res = await assessments.dashboard(id);
    setDetail(res.data?.data);
    try {
      const lb = await assessments.leaderboard(id);
      setLeaderboard(lb.data?.data || []);
    } catch {
      setLeaderboard([]);
    }
  }, [id]);

  useEffect(() => {
    load().catch((e) =>
      notify.error(e.response?.data?.message || "Failed to load dashboard")
    );
    api
      .get("/problems")
      .then((r) => setAllProblems(r.data?.data || r.data || []))
      .catch(() => {});
    const t = setInterval(() => load().catch(() => {}), 10000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    assessments
      .winners(id)
      .then((r) => setWinners(r.data?.data || []))
      .catch(() => {});
  }, [id, detail?.info?.status]);

  const invite = async () => {
    const list = emails
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!list.length) {
      notify.error("Enter at least one email");
      return;
    }
    try {
      setInviting(true);
      const res = await assessments.invite(id, { emails: list, sendEmail });
      const d = res.data?.data;
      notify.success(
        `Invites: ${d?.created ?? 0} new, ${d?.emailed ?? 0} emailed`
      );
      setEmails("");
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Invite failed");
    } finally {
      setInviting(false);
    }
  };

  const addProblem = async () => {
    if (!problemId) return;
    try {
      await assessments.addProblems(id, {
        problemIds: [Number(problemId)],
        points: [100],
      });
      notify.success("Problem added");
      setProblemId("");
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Add failed");
    }
  };

  const end = async () => {
    try {
      await assessments.end(id);
      notify.success("Assessment ended");
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Could not end");
    }
  };

  const confirmRemoveProblem = async () => {
    if (!removeTarget) return;
    try {
      await assessments.removeProblem(id, removeTarget.problemId);
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Remove failed");
    } finally {
      setShowRemoveModal(false);
      setRemoveTarget(null);
    }
  };

  const exportCsv = () => {
    const rows = detail?.participants || [];
    const header = [
      "rank",
      "fullName",
      "email",
      "college",
      "status",
      "score",
      "solved",
      "acceptance",
      "runtime",
      "violations",
      "finishReason",
    ];
    const lines = [header.join(",")];
    rows.forEach((p, i) => {
      lines.push(
        [
          p.rank ?? i + 1,
          JSON.stringify(p.fullName || ""),
          p.email,
          JSON.stringify(p.college || ""),
          p.status,
          p.score,
          p.solvedCount,
          p.acceptancePercent,
          p.totalRuntime,
          p.violationCount,
          JSON.stringify(p.finishReason || ""),
        ].join(",")
      );
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `assessment-${id}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const info = detail?.info;
  const stats = detail?.hostStats;

  if (!info) {
    return (
      <>
        <Navbar />
        <div className="page-shell">
          <Sidebar />
          <div className="page-content user-dashboard">
            <div className="asmt-page">
              <p className="text-muted">Loading host dashboard…</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <div className="asmt-page">
            <div className="asmt-page-head">
              <div>
                <h1 className="page-title">{info.name}</h1>
                <p className="asmt-brand-line">
                  {info.brandingLine || (
                    <>
                      Powered by CodeArena · In association with{" "}
                      <strong>{info.organizationName}</strong>
                    </>
                  )}
                </p>
                <p className="page-subtitle" style={{ marginBottom: 0 }}>
                  Code <strong>{info.publicCode}</strong> · {info.status} ·{" "}
                  {info.accessType} · Host monitoring only (you cannot
                  participate)
                </p>
              </div>
              <div className="asmt-page-actions">
                <Link
                  to={`/assessments/join/${info.publicCode}`}
                  className="btn btn-outline-secondary btn-sm"
                >
                  Candidate join link
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={exportCsv}
                >
                  Export results
                </button>
                {info.status !== "COMPLETED" && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowEndModal(true)}
                  >
                    End assessment
                  </button>
                )}
              </div>
            </div>

          <div className="asmt-stats">
            <div className="asmt-stat">
              <strong>{stats?.invited ?? 0}</strong>
              <span>Invited</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.registered ?? 0}</strong>
              <span>Registered</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.waiting ?? 0}</strong>
              <span>Waiting</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.inProgress ?? 0}</strong>
              <span>In progress</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.submitted ?? 0}</strong>
              <span>Submitted</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.disqualified ?? 0}</strong>
              <span>Disqualified</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.totalSubmissions ?? 0}</strong>
              <span>Submissions</span>
            </div>
            <div className="asmt-stat">
              <strong>{stats?.totalViolations ?? 0}</strong>
              <span>Violations</span>
            </div>
          </div>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <h2>Invite participants</h2>
            <p className="text-muted" style={{ marginTop: 0, fontSize: 14 }}>
              Each email gets a unique secret code. Codes are never shared across
              candidates.
            </p>
            <textarea
              className="form-control"
              rows={6}
              placeholder={"abc@gmail.com\nxyz@gmail.com\ntest@gmail.com"}
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
            />
            <label style={{ display: "flex", gap: 8, marginTop: 10, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
              />
              Send invitation emails (org, window, duration, join link, secret code)
            </label>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: 12 }}
              onClick={invite}
              disabled={inviting}
            >
              {inviting ? "Sending…" : "Generate invites"}
            </button>

            {(detail.invitations || []).length > 0 && (
              <div className="asmt-table-wrap" style={{ marginTop: 16 }}>
                <table className="asmt-table">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Secret code</th>
                      <th>Emailed</th>
                      <th>Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.invitations.map((inv) => (
                      <tr key={inv.id}>
                        <td>{inv.email}</td>
                        <td>
                          <code>{inv.secretCode}</code>
                        </td>
                        <td>{inv.emailSent ? "Yes" : "No"}</td>
                        <td>{inv.used ? "Yes" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <h2>Problems</h2>
            <ul style={{ margin: "0 0 12px", paddingLeft: 18 }}>
              {(detail.problems || []).map((p) => (
                <li key={p.problemId} style={{ marginBottom: 6 }}>
                  {p.title} ({p.points} pts){" "}
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      setRemoveTarget(p);
                      setShowRemoveModal(true);
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
              {!detail.problems?.length && (
                <li className="text-muted">No problems yet</li>
              )}
            </ul>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select
                className="form-select"
                style={{ maxWidth: 360 }}
                value={problemId}
                onChange={(e) => setProblemId(e.target.value)}
              >
                <option value="">Add problem…</option>
                {allProblems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={addProblem}>
                Add
              </button>
            </div>
          </section>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <h2>Participants</h2>
            <div className="asmt-table-wrap">
              <table className="asmt-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Solved</th>
                    <th>Violations</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.participants || []).map((p, i) => (
                    <tr key={p.id}>
                      <td>{p.rank ?? i + 1}</td>
                      <td>{p.fullName}</td>
                      <td>{p.email}</td>
                      <td>
                        <span className={`asmt-badge status-${p.status}`}>
                          {p.status}
                        </span>
                      </td>
                      <td>{p.score}</td>
                      <td>{p.solvedCount}</td>
                      <td>
                        {p.violationCount ?? 0}
                        {(p.violationCount ?? 0) > 0 ? " / 2" : ""}
                      </td>
                      <td>{p.finishReason || "—"}</td>
                    </tr>
                  ))}
                  {!detail.participants?.length && (
                    <tr>
                      <td colSpan={8} className="text-muted">
                        No participants yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <h2>Live leaderboard</h2>
            <p className="text-muted" style={{ marginTop: 0, fontSize: 14 }}>
              Ranked by score → acceptance % → runtime → submission time. Hosts
              monitor only — you cannot participate.
            </p>
            <div className="asmt-table-wrap">
              <table className="asmt-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Name</th>
                    <th>Score</th>
                    <th>Solved</th>
                    <th>Accept %</th>
                    <th>Runtime</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((r) => (
                    <tr key={r.participantId}>
                      <td className="asmt-medal">
                        {r.medal === "GOLD"
                          ? "🥇"
                          : r.medal === "SILVER"
                            ? "🥈"
                            : r.medal === "BRONZE"
                              ? "🥉"
                              : r.rank}
                      </td>
                      <td>{r.fullName}</td>
                      <td>{r.score}</td>
                      <td>{r.solvedCount}</td>
                      <td>
                        {r.acceptancePercent?.toFixed?.(1) ??
                          r.acceptancePercent ??
                          "—"}
                      </td>
                      <td>{r.totalRuntime ?? "—"}</td>
                      <td>{r.status || "—"}</td>
                    </tr>
                  ))}
                  {!leaderboard.length && (
                    <tr>
                      <td colSpan={7} className="text-muted">
                        Leaderboard empty — waiting for submissions
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {winners.length > 0 && (
            <section className="asmt-form-section">
              <h2>Winners</h2>
              <div className="asmt-table-wrap">
                <table className="asmt-table">
                  <thead>
                    <tr>
                      <th>Medal</th>
                      <th>Rank</th>
                      <th>Name</th>
                      <th>Score</th>
                      <th>Acceptance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {winners.map((w) => (
                      <tr key={w.participantId}>
                        <td className="asmt-medal">
                          {w.medal === "GOLD"
                            ? "🥇"
                            : w.medal === "SILVER"
                              ? "🥈"
                              : w.medal === "BRONZE"
                                ? "🥉"
                                : "⭐"}
                        </td>
                        <td>{w.rank}</td>
                        <td>{w.fullName}</td>
                        <td>{w.score}</td>
                        <td>{w.acceptancePercent?.toFixed?.(1) ?? w.acceptancePercent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          </div>
        </div>
      </div>
      <ConfirmModal
        show={showEndModal}
        title="End assessment"
        message="End this assessment for everyone? This cannot be undone."
        confirmLabel="End assessment"
        confirmVariant="danger"
        onConfirm={() => {
          setShowEndModal(false);
          end();
        }}
        onCancel={() => setShowEndModal(false)}
      />
      <ConfirmModal
        show={showRemoveModal}
        title="Remove problem"
        message={
          removeTarget
            ? `Remove "${removeTarget.title}" from this assessment?`
            : ""
        }
        confirmLabel="Remove"
        confirmVariant="danger"
        onConfirm={confirmRemoveProblem}
        onCancel={() => {
          setShowRemoveModal(false);
          setRemoveTarget(null);
        }}
      />
    </>
  );
}
