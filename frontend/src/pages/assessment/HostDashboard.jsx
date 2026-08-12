import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import AssessmentProblemManager from "../../components/AssessmentProblemManager";
import { assessments } from "../../api/assessmentApi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

export default function HostDashboard() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [emailInputs, setEmailInputs] = useState([""]);
  const [sendEmail, setSendEmail] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [allProblems, setAllProblems] = useState([]);
  const [winners, setWinners] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [showEndModal, setShowEndModal] = useState(false);
  const [busy, setBusy] = useState(false);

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
      notify.error(e.response?.data?.message || t("assessments:host_failed_load"))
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
    const list = emailInputs.map((s) => s.trim()).filter(Boolean);
    if (!list.length) {
      notify.error(t("assessments:host_enter_email"));
      return;
    }
    try {
      setInviting(true);
      const res = await assessments.invite(id, { emails: list, sendEmail });
      const d = res.data?.data;
      notify.success(
        t("assessments:host_invites_toast", { created: d?.created ?? 0, emailed: d?.emailed ?? 0 })
      );
      setEmailInputs([""]);
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:host_invite_failed"));
    } finally {
      setInviting(false);
    }
  };

  const addEmailRow = () => setEmailInputs([...emailInputs, ""]);
  const updateEmail = (i, val) => {
    const next = [...emailInputs];
    next[i] = val;
    setEmailInputs(next);
  };
  const removeEmail = (i) => {
    if (emailInputs.length <= 1) return;
    setEmailInputs(emailInputs.filter((_, idx) => idx !== i));
  };

  const handleCsvUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (!text) return;
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) {
        notify.error(t("assessments:host_csv_header"));
        return;
      }
      const header = lines[0].split(",").map((s) => s.trim().toLowerCase());
      const emailIdx = header.findIndex((h) =>
        ["email", "e-mail", "mail", "email address"].includes(h)
      );
      const emails = [];
      for (let i = 1; i < lines.length; i++) {
        const cells = lines[i].split(",").map((s) => s.trim().replace(/^"|"$/g, ""));
        const candidate = emailIdx >= 0 ? cells[emailIdx] : cells.find((c) => c.includes("@"));
        if (candidate && candidate.includes("@")) emails.push(candidate);
      }
      if (!emails.length) {
        notify.error(t("assessments:host_csv_no_emails"));
        return;
      }
      setEmailInputs(emails);
      notify.success(t("assessments:host_csv_loaded", { count: emails.length }));
    };
    reader.readAsText(file);
  };

  const addLibraryProblems = async (ids) => {
    setBusy(true);
    try {
      await assessments.addProblems(id, {
        problemIds: ids,
        points: ids.map(() => 100),
      });
      notify.success(t("assessments:host_added_problems", { count: ids.length }));
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:host_add_failed"));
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
      notify.error(e.response?.data?.message || t("assessments:host_remove_failed"));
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
      notify.error(e.response?.data?.message || t("assessments:host_reorder_failed"));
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
      notify.success(t("assessments:host_custom_added", { title: problem.title }));
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:create_failed"));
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
      notify.success(t("assessments:host_custom_updated"));
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:host_update_failed"));
      throw e;
    } finally {
      setBusy(false);
    }
  };

  const loadCustomForEdit = async (problemId) => {
    const res = await api.get(`/problems/${problemId}`);
    return res.data?.data || res.data;
  };

  const end = async () => {
    try {
      await assessments.end(id);
      notify.success(t("assessments:ended_toast"));
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:host_could_not_end"));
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
            <div className="asmt-page" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 300 }}>
              <div className="spinner" />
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
            {/* Hero */}
            <div className="asmt-host-hero">
              <div className="asmt-host-hero-info">
                <h1 className="asmt-host-hero-title">{info.name}</h1>
                <p className="asmt-brand-line">
                  {info.brandingLine || (
                    <>
                      Powered by CodeArena · In association with{" "}
                      <strong>{info.organizationName}</strong>
                    </>
                  )}
                </p>
                <div className="asmt-host-hero-meta">
                  <span className="asmt-host-hero-tag">📋 Code <strong>{info.publicCode}</strong></span>
                  <span className="asmt-host-hero-tag">📅 {info.windowStart ? new Date(info.windowStart).toLocaleDateString() : "—"}</span>
                  <span className="asmt-host-hero-tag">🕒 {info.durationMinutes} min</span>
                  <span className="asmt-host-hero-tag">👥 Max <strong>{info.maxParticipants}</strong></span>
                  <span className="asmt-host-hero-tag">📚 {detail?.problems?.length ?? 0} problems</span>
                  <span className={`asmt-badge ${info.status === "COMPLETED" ? "status-COMPLETED" : info.status === "RUNNING" ? "status-RUNNING" : info.status === "SCHEDULED" ? "status-SCHEDULED" : "status-DRAFT"}`}>
                    {info.status}
                  </span>
                  <span className={`asmt-badge ${info.accessType === "CAMPUS_DRIVE" ? "asmt-badge-campus" : "asmt-badge-invite"}`}>
                    {info.accessType?.replace(/_/g, " ")}
                  </span>
                </div>
              </div>
              <div className="asmt-host-hero-actions">
                <Link
                  to={`/assessments/${id}/problems`}
                  className="btn btn-outline-secondary btn-sm"
                >
                  {t("assessments:host_manage_problems")}
                </Link>
                <Link
                  to={`/assessments/${id}/results`}
                  className="btn btn-primary btn-sm"
                >
                  {t("assessments:host_results")}
                </Link>
                <Link
                  to={`/assessments/join/${info.publicCode}`}
                  className="btn btn-outline-secondary btn-sm"
                >
                  {t("assessments:join_link_label")}
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={exportCsv}
                >
                  {t("assessments:host_export_csv")}
                </button>
                {info.status !== "COMPLETED" && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setShowEndModal(true)}
                  >
                    {t("assessments:host_end_assessment")}
                  </button>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="asmt-stats">
              <div className="asmt-stat">
                <div className="asmt-stat-icon">👥</div>
                <strong>{stats?.invited ?? 0}</strong>
                <span>{t("assessments:stat_invited")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">✅</div>
                <strong>{stats?.registered ?? 0}</strong>
                <span>{t("assessments:stat_registered")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">⏳</div>
                <strong>{stats?.waiting ?? 0}</strong>
                <span>{t("assessments:stat_waiting")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">📝</div>
                <strong>{stats?.inProgress ?? 0}</strong>
                <span>{t("assessments:stat_in_progress")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">📤</div>
                <strong>{stats?.submitted ?? 0}</strong>
                <span>{t("assessments:stat_submitted")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">🚫</div>
                <strong>{stats?.disqualified ?? 0}</strong>
                <span>{t("assessments:stat_disqualified")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">📊</div>
                <strong>{stats?.totalSubmissions ?? 0}</strong>
                <span>{t("assessments:stat_submissions")}</span>
              </div>
              <div className="asmt-stat">
                <div className="asmt-stat-icon">⚠️</div>
                <strong>{stats?.totalViolations ?? 0}</strong>
                <span>{t("assessments:stat_violations")}</span>
              </div>
            </div>

          <section className="asmt-form-section asmt-invite-section" style={{ marginBottom: 18 }}>
            <h2><span className="asmt-section-icon">📧</span>{t("assessments:host_invite_title")}</h2>
            <p className="text-muted" style={{ marginTop: 0, fontSize: 14 }}>
              {t("assessments:host_invite_desc")}
            </p>
            {emailInputs.map((email, i) => (
              <div key={i} className="asmt-invite-email-row">
                <input
                  className="form-control"
                  type="email"
                  placeholder={t("assessments:host_email_placeholder", { count: i + 1 })}
                  value={email}
                  onChange={(e) => updateEmail(i, e.target.value)}
                />
                {emailInputs.length > 1 && (
                  <button type="button" className="btn-remove" onClick={() => removeEmail(i)} title={t("assessments:remove_label")}>×</button>
                )}
              </div>
            ))}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={addEmailRow}>
                {t("assessments:host_add_another")}
              </button>
              <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>{t("assessments:host_or")}</span>
              <input
                type="file"
                accept=".csv"
                id="csv-upload"
                style={{ display: "none" }}
                onChange={(e) => { handleCsvUpload(e.target.files?.[0]); e.target.value = ""; }}
              />
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => document.getElementById("csv-upload").click()}>
                {t("assessments:host_upload_csv")}
              </button>
            </div>
            <label style={{ display: "flex", gap: 8, marginTop: 12, fontSize: 14, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
              />
              {t("assessments:host_send_emails_label")}
            </label>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 16 }}
              onClick={invite}
              disabled={inviting}
            >
              {inviting ? t("assessments:host_sending") : t("assessments:host_generate_invites")}
            </button>

            {(detail.invitations || []).length > 0 && (
              <div className="asmt-table-wrap" style={{ marginTop: 16 }}>
                <table className="asmt-table">
                  <thead>
                    <tr>
                      <th>{t("assessments:host_col_email")}</th>
                      <th>{t("assessments:host_col_secret_code")}</th>
                      <th>{t("assessments:host_col_emailed")}</th>
                      <th>{t("assessments:host_col_used")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.invitations.map((inv) => (
                      <tr key={inv.id}>
                        <td>{inv.email}</td>
                        <td>
                          <code>{inv.secretCode}</code>
                        </td>
                        <td>{inv.emailSent ? t("assessments:host_yes") : t("assessments:host_no")}</td>
                        <td>{inv.used ? t("assessments:host_yes") : t("assessments:host_no")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <AssessmentProblemManager
              libraryProblems={allProblems}
              mode="host"
              assessmentId={id}
              linkedProblems={detail?.problems || []}
              onAddLibrary={addLibraryProblems}
              onRemoveLinked={removeLinkedProblem}
              onReorderLinked={reorderLinkedProblems}
              onAddCustom={addCustomProblem}
              onUpdateCustom={updateCustomProblem}
              onLoadCustomForEdit={loadCustomForEdit}
              busy={busy}
            />
          </section>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <h2>{t("assessments:host_participants")}</h2>
            <div className="asmt-table-wrap">
              <table className="asmt-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t("assessments:host_col_name")}</th>
                    <th>{t("assessments:host_col_email")}</th>
                    <th>{t("assessments:host_col_status")}</th>
                    <th>{t("assessments:host_col_score")}</th>
                    <th>{t("assessments:host_col_solved")}</th>
                    <th>{t("assessments:host_col_violations")}</th>
                    <th>{t("assessments:host_col_reason")}</th>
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
                      <td colSpan={8}>
                        <div className="asmt-empty">
                          <div className="asmt-empty-icon">👥</div>
                          <h3 className="asmt-empty-title">{t("assessments:host_no_participants")}</h3>
                          <p className="asmt-empty-text">{t("assessments:host_no_participants_sub")}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="asmt-form-section" style={{ marginBottom: 18 }}>
            <h2>{t("assessments:host_live_leaderboard")}</h2>
            <p className="text-muted" style={{ marginTop: 0, fontSize: 14 }}>
              {t("assessments:host_lb_desc")}
            </p>
            <div className="asmt-table-wrap">
              <table className="asmt-table">
                <thead>
                  <tr>
                    <th>{t("assessments:host_col_rank")}</th>
                    <th>{t("assessments:host_col_name")}</th>
                    <th>{t("assessments:host_col_score")}</th>
                    <th>{t("assessments:host_col_solved")}</th>
                    <th>{t("assessments:host_acceptance_pct")}</th>
                    <th>{t("assessments:host_col_runtime")}</th>
                    <th>{t("assessments:host_col_status")}</th>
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
                      <td colSpan={7}>
                        <div className="asmt-empty">
                          <div className="asmt-empty-icon">🏆</div>
                          <h3 className="asmt-empty-title">{t("assessments:host_lb_empty")}</h3>
                          <p className="asmt-empty-text">{t("assessments:host_lb_empty_sub")}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {winners.length > 0 && (
            <section className="asmt-form-section">
              <h2>{t("assessments:host_winners")}</h2>
              <div className="asmt-table-wrap">
                <table className="asmt-table">
                  <thead>
                    <tr>
                      <th>{t("assessments:host_medal")}</th>
                      <th>{t("assessments:host_col_rank")}</th>
                      <th>{t("assessments:host_col_name")}</th>
                      <th>{t("assessments:host_col_score")}</th>
                      <th>{t("assessments:host_acceptance_pct")}</th>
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
        title={t("assessments:host_end_assessment")}
        message={t("assessments:host_end_modal_message")}
        confirmLabel={t("assessments:host_end_assessment")}
        confirmVariant="danger"
        onConfirm={() => {
          setShowEndModal(false);
          end();
        }}
        onCancel={() => setShowEndModal(false)}
      />
    </>
  );
}
