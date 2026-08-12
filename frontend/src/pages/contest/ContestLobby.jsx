import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ProblemModal from "../../components/ProblemModal";
import ConfirmModal from "../../components/ConfirmModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

function formatCountdown(totalSec, t) {
  if (totalSec == null || totalSec < 0) return null;
  const s = Math.floor(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return t("contests.lobby.countdown_hms", { h, m, s: sec });
  if (m > 0) return t("contests.lobby.countdown_ms", { m, s: sec });
  return t("contests.lobby.countdown_s", { s: sec });
}

function formatWhen(iso) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function ContestLobby() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [library, setLibrary] = useState([]);
  const [libSearch, setLibSearch] = useState("");
  const [selectedLib, setSelectedLib] = useState({});
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);
  const [inviteEmails, setInviteEmails] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [includeParticipants, setIncludeParticipants] = useState(true);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [tick, setTick] = useState(0);
  const [showEndModal, setShowEndModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRegenModal, setShowRegenModal] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/rooms/${id}`);
      setDetail(res.data?.data || null);
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.load_failed"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  // Local countdown tick for scheduled rooms
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    api
      .get("/problems")
      .then((res) => setLibrary(res.data?.data || []))
      .catch(() => {});
  }, []);

  const room = detail?.room;
  // localStorage fallback: Jackson sometimes omits "is" prefix on booleans
  const role = localStorage.getItem("role");
  const isCreator = !!(room?.isCreator ?? room?.creator);
  const isAdmin = role === "ADMIN" || !!(room?.isAdmin ?? room?.admin);
  /** Host or platform admin — manage room, never compete */
  const canManage = !!(isCreator || isAdmin);
  const isParticipant = !!(room?.isParticipant ?? room?.participant);
  const status = room?.status;

  const secondsUntilStart = useMemo(() => {
    if (!room || room.status !== "SCHEDULED") return null;
    void tick; // recompute every second
    if (room.startTime) {
      const ms = new Date(room.startTime).getTime() - Date.now();
      return Math.max(0, Math.floor(ms / 1000));
    }
    if (room.secondsUntilStart != null) {
      return Math.max(0, Number(room.secondsUntilStart) - tick);
    }
    return null;
  }, [room, tick]);

  useEffect(() => {
    if (status === "RUNNING" && isParticipant && !canManage) {
      navigate(`/contests/${id}/play`, { replace: true });
    }
  }, [status, isParticipant, id, navigate, canManage]);

  const attachedIds = useMemo(
    () => new Set((detail?.problems || []).map((p) => p.problemId)),
    [detail]
  );

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return library
      .filter((p) => !attachedIds.has(p.id))
      .filter((p) => {
        if (!q) return true;
        return (
          String(p.id).includes(q) ||
          (p.title && p.title.toLowerCase().includes(q)) ||
          (p.topics && p.topics.toLowerCase().includes(q))
        );
      })
      .slice(0, 60);
  }, [library, libSearch, attachedIds]);

  const start = async () => {
    try {
      await api.post(`/rooms/${id}/start`);
      notify.success(t("contests.lobby.contest_started"));
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.start_failed"));
    }
  };

  const end = async () => {
    try {
      await api.post(`/rooms/${id}/end`);
      notify.success(t("contests.lobby.contest_ended"));
      await load();
      navigate(`/contests/${id}/results`);
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.end_failed"));
    }
  };

  const deleteRoom = async () => {
    try {
      await api.delete(`/rooms/${id}`);
      notify.success(t("contests.lobby.room_deleted"));
      navigate("/contests");
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.delete_failed"));
    }
  };

  const join = async () => {
    try {
      const code = prompt(t("contests.lobby.access_prompt"), "");
      await api.post("/rooms/join", {
        roomCode: room.roomCode,
        accessCode: code || undefined,
      });
      notify.success(t("contests.lobby.joined"));
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.join_failed"));
    }
  };

  const toggleLib = (pid) => {
    setSelectedLib((s) => {
      const next = { ...s };
      if (next[pid] != null) delete next[pid];
      else next[pid] = 100;
      return next;
    });
  };

  const addSelectedLibrary = async () => {
    const problemIds = Object.keys(selectedLib).map(Number);
    if (!problemIds.length) {
      notify.error(t("contests.lobby.select_lib"));
      return;
    }
    try {
      await api.post(`/rooms/${id}/problems`, {
        problemIds,
        problemPoints: selectedLib,
      });
      notify.success(t("contests.lobby.added_problems", { count: problemIds.length }));
      setSelectedLib({});
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.add_failed"));
    }
  };

  const saveCustomProblem = async (problem) => {
    if (!problem.title?.trim() || !problem.description?.trim()) {
      notify.error(t("contests.lobby.title_desc_required"));
      return;
    }
    const samples = problem.sampleTests || [];
    const hidden = problem.hiddenTests || [];
    if (!samples.length && !problem.sampleInput) {
      notify.error(t("contests.lobby.sample_required"));
      return;
    }
    try {
      setSavingCustom(true);
      await api.post(`/rooms/${id}/problems/custom`, {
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
        sampleTests: samples.map((t) => ({
          input: t.input || "",
          expectedOutput: t.expectedOutput || t.output || "",
        })),
        hiddenTests: hidden.map((t) => ({
          input: t.input || "",
          expectedOutput: t.expectedOutput || t.output || "",
        })),
      });
      notify.success(t("contests.lobby.custom_created"));
      setShowCustomModal(false);
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.custom_failed"));
    } finally {
      setSavingCustom(false);
    }
  };

  const removeProblem = async (pid) => {
    try {
      await api.delete(`/rooms/${id}/problems/${pid}`);
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests.lobby.remove_failed"));
    }
  };

  const copyInvite = () => {
    const link = `${window.location.origin}/contests/join/${room.roomCode}`;
    const secret = room.accessCode
      ? `\n${t("contests.lobby.invite_secret_line", { code: room.accessCode })}`
      : room.requiresAccessCode
        ? `\n${t("contests.lobby.invite_secret_ask")}`
        : "";
    const when = room.startTime
      ? `\n${t("contests.lobby.invite_scheduled", { when: formatWhen(room.startTime) })}`
      : "";
    navigator.clipboard?.writeText(
      t("contests.lobby.invite_text", {
        name: room.name,
        code: room.roomCode,
        secret,
        when,
        link,
      })
    );
    notify.success(t("contests.lobby.invite_copied"));
  };

  const sendInvites = async (e) => {
    e?.preventDefault?.();
    const emails = inviteEmails
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!includeParticipants && !emails.length) {
      notify.error(t("contests.lobby.invite_emails_required"));
      return;
    }
    try {
      setSendingInvite(true);
      const res = await api.post(`/rooms/${id}/invite`, {
        emails,
        includeParticipants,
        message: inviteMessage || undefined,
        reminder: room?.status === "SCHEDULED",
      });
      const data = res.data?.data;
      notify.success(
        t("contests.lobby.sent_invites", { count: data?.sent ?? 0 }) +
          (data?.failed ? t("contests.lobby.sent_failed", { count: data.failed }) : "")
      );
      if (data?.failedTo?.length) {
        notify.error(t("contests.lobby.failed_to", { emails: data.failedTo.join(", ") }));
      }
    } catch (err) {
      notify.error(err.response?.data?.message || t("contests.lobby.invite_failed"));
    } finally {
      setSendingInvite(false);
    }
  };

  const regenerateSecret = async () => {
    try {
      const res = await api.post(`/rooms/${id}/regenerate-secret`);
      notify.success(
        t("contests.lobby.new_secret", {
          code: res.data?.data?.accessCode || t("contests.lobby.updated"),
        })
      );
      load();
    } catch (err) {
      notify.error(err.response?.data?.message || t("contests.lobby.regen_failed"));
    } finally {
      setShowRegenModal(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="page-shell">
          <Sidebar />
          <div className="page-content">
            <p className="text-muted">{t("contest.lobby_loading")}</p>
          </div>
        </div>
      </>
    );
  }

  if (!room) {
    return (
      <>
        <Navbar />
        <div className="page-shell">
          <Sidebar />
          <div className="page-content">
            <p>{t("contest.room_not_found")}</p>
            <Link to="/contests">{t("contests.lobby.back")}</Link>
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
          <div className="lobby-hero">
            <div className="contest-meta" style={{ marginBottom: 8 }}>
              <span className={`contest-chip status-${room.status}`}>{room.status}</span>
              <span className={`contest-chip type-${room.roomType}`}>{room.roomType}</span>
              <span className="contest-chip">{room.roomCode}</span>
            </div>
            <h1>{room.name}</h1>
            <p className="text-muted" style={{ margin: 0 }}>
              {room.description || t("contests.lobby.no_description")}
            </p>
            <div className="lobby-stats">
              <div>
                <strong>{room.durationMinutes}m</strong>
                <span>{t("contests.lobby.duration")}</span>
              </div>
              <div>
                <strong>{room.problemCount}</strong>
                <span>{t("contest.problems")}</span>
              </div>
              <div>
                <strong>
                  {room.participantCount}/{room.maxParticipants}
                </strong>
                <span>{t("contest.participants")}</span>
              </div>
              <div>
                <strong>Top {room.winnerCount}</strong>
                <span>{t("contest.winners")}</span>
              </div>
              <div>
                <strong>{room.creatorName}</strong>
                <span>{t("contest.host")}</span>
              </div>
              {room.startTime && (
                <div>
                  <strong>{formatWhen(room.startTime)}</strong>
                  <span>{t("contest.scheduled_start")}</span>
                </div>
              )}
              {room.status === "SCHEDULED" && secondsUntilStart != null && (
                <div>
                  <strong>{formatCountdown(secondsUntilStart, t)}</strong>
                  <span>{t("contest.auto_starts")}</span>
                </div>
              )}
            </div>
            <div className="contest-actions-row" style={{ marginTop: 16, marginBottom: 0 }}>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={copyInvite}>
                {t("contests.lobby.copy_invite")}
              </button>
              {!isParticipant && !canManage && (
                <button type="button" className="btn btn-primary btn-sm" onClick={join}>
                  {t("contests.lobby.join_room")}
                </button>
              )}
              {isCreator && (
                <span className="contest-chip" title={t("contests.lobby.host_title")}>
                  {t("contests.lobby.host_chip")}
                </span>
              )}
              {isAdmin && (
                <span className="contest-chip" title={t("contests.lobby.admin_title")}>
                  {t("contests.lobby.admin_chip")}
                </span>
              )}
              {canManage && room.status !== "RUNNING" && room.status !== "COMPLETED" && (
                <button type="button" className="btn btn-primary btn-sm" onClick={start}>
                  {t("contests.lobby.start_contest")}
                </button>
              )}
              {canManage && room.status === "RUNNING" && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setShowEndModal(true)}>
                  {t("contests.lobby.end_contest")}
                </button>
              )}
              {canManage && room.status !== "COMPLETED" && (
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowDeleteModal(true)}
                >
                  {t("contests.lobby.delete_room")}
                </button>
              )}
              {/* Only contestants enter the arena — never host/admin as players */}
              {isParticipant && !canManage && room.status === "RUNNING" && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/contests/${id}/play`)}
                >
                  {t("contests.lobby.enter_arena")}
                </button>
              )}
              {room.status === "COMPLETED" && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/contests/${id}/results`)}
                >
                  {t("contests.lobby.results_winners")}
                </button>
              )}
              <Link to={`/contests/${id}/leaderboard`} className="btn btn-outline-secondary btn-sm">
                {t("nav.leaderboard")}
              </Link>
            </div>
          </div>

          {room.status === "DRAFT" || room.status === "SCHEDULED" ? (
            <div className="section-card" style={{ marginBottom: 16 }}>
              <div className="section-body">
                <p className="mb-0" style={{ fontWeight: 600 }}>
                  {t("contests.lobby.waiting_room")}
                  {room.status === "SCHEDULED" && room.startTime
                    ? ` ${t("contests.lobby.auto_starts_at", { when: formatWhen(room.startTime) })}`
                    : ""}
                  {canManage
                    ? ` ${t("contests.lobby.manage_hint")}`
                    : ` ${t("contests.lobby.participant_hint")}`}
                </p>
              </div>
            </div>
          ) : null}

          {canManage && (
            <div className="section-card" style={{ marginBottom: 16 }}>
              <div className="section-head">
                <h3>{t("contests.lobby.secret_section")}</h3>
              </div>
              <div className="section-body" style={{ display: "grid", gap: 14 }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "rgba(99,102,241,0.08)",
                    }}
                  >
                    <div className="text-muted" style={{ fontSize: 12, fontWeight: 700 }}>
                      {t("contests.lobby.room_code_label")}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1 }}>
                      {room.roomCode}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "rgba(168,85,247,0.1)",
                    }}
                  >
                    <div className="text-muted" style={{ fontSize: 12, fontWeight: 700 }}>
                      {t("contests.lobby.secret_join_code_label")}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1 }}>
                      {room.accessCode || "—"}
                    </div>
                  </div>
                </div>
                <div className="contest-actions-row" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setShowRegenModal(true)}
                  >
                    {t("contests.lobby.regenerate_secret")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      if (room.accessCode) {
                        navigator.clipboard?.writeText(room.accessCode);
                        notify.success(t("contests.lobby.secret_copied"));
                      }
                    }}
                  >
                    {t("contests.lobby.copy_secret")}
                  </button>
                </div>

                <form onSubmit={sendInvites} style={{ display: "grid", gap: 10 }}>
                  <div>
                    <label className="form-label">
                      {t("contests.lobby.emails_label")}
                    </label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="alice@college.edu, bob@gmail.com"
                      value={inviteEmails}
                      onChange={(e) => setInviteEmails(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label">{t("contests.lobby.note_label")}</label>
                    <input
                      className="form-control"
                      placeholder={t("contests.lobby.note_placeholder")}
                      value={inviteMessage}
                      onChange={(e) => setInviteMessage(e.target.value)}
                    />
                  </div>
                  <label
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={includeParticipants}
                      onChange={(e) => setIncludeParticipants(e.target.checked)}
                    />
                    {t("contests.lobby.email_participants", {
                      count: room.participantCount || 0,
                    })}
                  </label>
                  <div className="contest-actions-row" style={{ marginBottom: 0 }}>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={sendingInvite}
                    >
                      {sendingInvite ? t("assessments.sending") : t("contests.lobby.send_invites")}
                    </button>
                  </div>
                  <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
                    {t("contests.lobby.invite_note")}
                  </p>
                </form>
              </div>
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            <div className="section-card">
              <div className="section-head">
                <h3>{t("contest.problems")}</h3>
              </div>
              <div className="section-body">
                {(detail.problems || []).length === 0 ? (
                  <p className="text-muted">{t("contest.no_problems")}</p>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {detail.problems.map((p) => (
                      <li
                        key={p.problemId}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 8,
                          padding: "10px 0",
                          borderBottom: "1px solid var(--border)",
                          fontWeight: 600,
                        }}
                      >
                        <span>
                          {p.title}{" "}
                          <span className="contest-chip">
                            {t(`problems.${String(p.difficulty).toLowerCase()}`, {
                              defaultValue: p.difficulty,
                            })}
                          </span>{" "}
                          <span className="contest-chip">
                            {t("contests.lobby.points_pts", { points: p.points })}
                          </span>
                        </span>
                        {canManage && status !== "COMPLETED" && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => removeProblem(p.problemId)}
                          >
                            {t("contests.lobby.remove")}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {canManage && status !== "COMPLETED" && (
                  <div style={{ marginTop: 16, display: "grid", gap: 14 }}>
                    <div className="contest-actions-row" style={{ marginBottom: 0 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setShowCustomModal(true)}
                        disabled={savingCustom}
                      >
                        {t("contests.lobby.create_custom")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={addSelectedLibrary}
                        disabled={!Object.keys(selectedLib).length}
                      >
                        {t("contests.lobby.add_selected", {
                          count: Object.keys(selectedLib).length,
                        })}
                      </button>
                    </div>

                    <div>
                      <label className="form-label">{t("contest.library_problems")}</label>
                      <input
                        className="form-control"
                        placeholder={t("contests.lobby.search_placeholder")}
                        value={libSearch}
                        onChange={(e) => setLibSearch(e.target.value)}
                        style={{ marginBottom: 8 }}
                      />
                      <div
                        style={{
                          maxHeight: 220,
                          overflow: "auto",
                          border: "1px solid var(--border)",
                          borderRadius: 12,
                          padding: 6,
                        }}
                      >
                        {filteredLibrary.length === 0 ? (
                          <p className="text-muted" style={{ padding: 8, margin: 0 }}>
                            {t("contests.lobby.no_matching")}
                          </p>
                        ) : (
                          filteredLibrary.map((p) => (
                            <label
                              key={p.id}
                              style={{
                                display: "flex",
                                gap: 10,
                                alignItems: "center",
                                padding: "8px 6px",
                                borderBottom: "1px solid var(--border)",
                                cursor: "pointer",
                                fontWeight: 600,
                                fontSize: 13,
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={selectedLib[p.id] != null}
                                onChange={() => toggleLib(p.id)}
                              />
                              <span style={{ flex: 1 }}>
                                #{p.id} {p.title}
                              </span>
                              <span className="contest-chip">
                                {t(`problems.${String(p.difficulty).toLowerCase()}`, {
                                  defaultValue: p.difficulty,
                                })}
                              </span>
                              {selectedLib[p.id] != null && (
                                <input
                                  type="number"
                                  className="form-control"
                                  style={{ width: 72 }}
                                  title={t("contests.lobby.contest_points")}
                                  value={selectedLib[p.id]}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    setSelectedLib((s) => ({
                                      ...s,
                                      [p.id]: Number(e.target.value) || 0,
                                    }))
                                  }
                                />
                              )}
                            </label>
                          ))
                        )}
                      </div>
                      <p className="text-muted" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
                        {t("contests.lobby.custom_same_editor")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="section-card">
              <div className="section-head">
                <h3>{t("contest.participants")}</h3>
              </div>
              <div className="section-body">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t("leaderboard.col_name")}</th>
                      <th>{t("contest.score")}</th>
                      <th>{t("contest.solved")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail.participants || []).map((p) => (
                      <tr key={p.userId}>
                        <td>{p.rank}</td>
                        <td className="fw-bold">{p.fullName}</td>
                        <td>{p.score}</td>
                        <td>{p.solvedCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <ProblemModal
            show={showCustomModal}
            onClose={() => !savingCustom && setShowCustomModal(false)}
            onSave={saveCustomProblem}
            initialData={null}
          />
          <ConfirmModal
            show={showEndModal}
            title={t("contests.lobby.end_contest")}
            message={t("contests.lobby.end_confirm_msg")}
            confirmLabel={t("contests.lobby.end_contest")}
            confirmVariant="danger"
            onConfirm={() => {
              setShowEndModal(false);
              end();
            }}
            onCancel={() => setShowEndModal(false)}
          />
          <ConfirmModal
            show={showDeleteModal}
            title={t("contests.lobby.delete_room")}
            message={t("contests.lobby.delete_confirm_msg")}
            confirmLabel={t("common.delete")}
            confirmVariant="danger"
            onConfirm={() => {
              setShowDeleteModal(false);
              deleteRoom();
            }}
            onCancel={() => setShowDeleteModal(false)}
          />
          <ConfirmModal
            show={showRegenModal}
            title={t("contests.lobby.regen_title")}
            message={t("contests.lobby.regen_msg")}
            confirmLabel={t("contests.lobby.regenerate")}
            confirmVariant="warning"
            onConfirm={regenerateSecret}
            onCancel={() => setShowRegenModal(false)}
          />
        </div>
      </div>
    </>
  );
}
