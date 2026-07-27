import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ProblemModal from "../../components/ProblemModal";
import ConfirmModal from "../../components/ConfirmModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

function formatCountdown(totalSec) {
  if (totalSec == null || totalSec < 0) return null;
  const s = Math.floor(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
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
      notify.error(e.response?.data?.message || "Failed to load room");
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
      notify.success("Contest started!");
      await load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Start failed");
    }
  };

  const end = async () => {
    try {
      await api.post(`/rooms/${id}/end`);
      notify.success("Contest ended");
      await load();
      navigate(`/contests/${id}/results`);
    } catch (e) {
      notify.error(e.response?.data?.message || "End failed");
    }
  };

  const deleteRoom = async () => {
    try {
      await api.delete(`/rooms/${id}`);
      notify.success("Room deleted");
      navigate("/contests");
    } catch (e) {
      notify.error(e.response?.data?.message || "Delete failed");
    }
  };

  const join = async () => {
    try {
      const code = prompt("Access code (leave blank if public)", "");
      await api.post("/rooms/join", {
        roomCode: room.roomCode,
        accessCode: code || undefined,
      });
      notify.success("Joined");
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Join failed");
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
      notify.error("Select at least one library problem");
      return;
    }
    try {
      await api.post(`/rooms/${id}/problems`, {
        problemIds,
        problemPoints: selectedLib,
      });
      notify.success(`Added ${problemIds.length} problem(s)`);
      setSelectedLib({});
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Add failed");
    }
  };

  const saveCustomProblem = async (problem) => {
    if (!problem.title?.trim() || !problem.description?.trim()) {
      notify.error("Title and description are required");
      return;
    }
    const samples = problem.sampleTests || [];
    const hidden = problem.hiddenTests || [];
    if (!samples.length && !problem.sampleInput) {
      notify.error("Add at least one sample test case");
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
      notify.success("Custom problem created and added to contest");
      setShowCustomModal(false);
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Custom problem failed");
    } finally {
      setSavingCustom(false);
    }
  };

  const removeProblem = async (pid) => {
    try {
      await api.delete(`/rooms/${id}/problems/${pid}`);
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Remove failed");
    }
  };

  const copyInvite = () => {
    const link = `${window.location.origin}/contests/join/${room.roomCode}`;
    const secret = room.accessCode
      ? `\nSecret join code: ${room.accessCode}`
      : room.requiresAccessCode
        ? "\nSecret join code: (ask the host)"
        : "";
    const when = room.startTime
      ? `\nScheduled start: ${formatWhen(room.startTime)}`
      : "";
    navigator.clipboard?.writeText(
      `Contest: ${room.name}\nRoom code: ${room.roomCode}${secret}${when}\nLink: ${link}`
    );
    notify.success("Invite copied");
  };

  const sendInvites = async (e) => {
    e?.preventDefault?.();
    const emails = inviteEmails
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!includeParticipants && !emails.length) {
      notify.error("Add emails or enable “include registered participants”");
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
        `Sent ${data?.sent ?? 0} invite(s)` +
          (data?.failed ? ` · ${data.failed} failed` : "")
      );
      if (data?.failedTo?.length) {
        notify.error(`Failed: ${data.failedTo.join(", ")}`);
      }
    } catch (err) {
      notify.error(err.response?.data?.message || "Invite failed");
    } finally {
      setSendingInvite(false);
    }
  };

  const regenerateSecret = async () => {
    try {
      const res = await api.post(`/rooms/${id}/regenerate-secret`);
      notify.success(`New secret: ${res.data?.data?.accessCode || "updated"}`);
      load();
    } catch (err) {
      notify.error(err.response?.data?.message || "Regenerate failed");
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
            <p className="text-muted">Loading lobby…</p>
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
            <p>Room not found</p>
            <Link to="/contests">Back</Link>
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
              {room.description || "No description provided."}
            </p>
            <div className="lobby-stats">
              <div>
                <strong>{room.durationMinutes}m</strong>
                <span>Duration</span>
              </div>
              <div>
                <strong>{room.problemCount}</strong>
                <span>Problems</span>
              </div>
              <div>
                <strong>
                  {room.participantCount}/{room.maxParticipants}
                </strong>
                <span>Participants</span>
              </div>
              <div>
                <strong>Top {room.winnerCount}</strong>
                <span>Winners</span>
              </div>
              <div>
                <strong>{room.creatorName}</strong>
                <span>Host</span>
              </div>
              {room.startTime && (
                <div>
                  <strong>{formatWhen(room.startTime)}</strong>
                  <span>Scheduled start</span>
                </div>
              )}
              {room.status === "SCHEDULED" && secondsUntilStart != null && (
                <div>
                  <strong>{formatCountdown(secondsUntilStart)}</strong>
                  <span>Auto-starts in</span>
                </div>
              )}
            </div>
            <div className="contest-actions-row" style={{ marginTop: 16, marginBottom: 0 }}>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={copyInvite}>
                Copy invite
              </button>
              {!isParticipant && !canManage && (
                <button type="button" className="btn btn-primary btn-sm" onClick={join}>
                  Join room
                </button>
              )}
              {isCreator && (
                <span className="contest-chip" title="Hosts manage the room only">
                  Host (not competing)
                </span>
              )}
              {isAdmin && (
                <span className="contest-chip" title="Platform admin moderation">
                  Admin (moderator)
                </span>
              )}
              {canManage && room.status !== "RUNNING" && room.status !== "COMPLETED" && (
                <button type="button" className="btn btn-primary btn-sm" onClick={start}>
                  Start contest
                </button>
              )}
              {canManage && room.status === "RUNNING" && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setShowEndModal(true)}>
                  End contest
                </button>
              )}
              {canManage && room.status !== "COMPLETED" && (
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowDeleteModal(true)}
                >
                  Delete room
                </button>
              )}
              {/* Only contestants enter the arena — never host/admin as players */}
              {isParticipant && !canManage && room.status === "RUNNING" && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/contests/${id}/play`)}
                >
                  Enter arena
                </button>
              )}
              {room.status === "COMPLETED" && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/contests/${id}/results`)}
                >
                  Results & winners
                </button>
              )}
              <Link to={`/contests/${id}/leaderboard`} className="btn btn-outline-secondary btn-sm">
                Leaderboard
              </Link>
            </div>
          </div>

          {room.status === "DRAFT" || room.status === "SCHEDULED" ? (
            <div className="section-card" style={{ marginBottom: 16 }}>
              <div className="section-body">
                <p className="mb-0" style={{ fontWeight: 600 }}>
                  Waiting room — contest has not started yet.
                  {room.status === "SCHEDULED" && room.startTime
                    ? ` Auto-starts at ${formatWhen(room.startTime)}.`
                    : ""}
                  {canManage
                    ? " Add problems, email invites with the secret code, or start manually."
                    : " Wait for the scheduled start or the host."}
                </p>
              </div>
            </div>
          ) : null}

          {canManage && (
            <div className="section-card" style={{ marginBottom: 16 }}>
              <div className="section-head">
                <h3>Secret code &amp; email invites</h3>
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
                      ROOM CODE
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
                      SECRET JOIN CODE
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
                    Regenerate secret
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      if (room.accessCode) {
                        navigator.clipboard?.writeText(room.accessCode);
                        notify.success("Secret copied");
                      }
                    }}
                  >
                    Copy secret
                  </button>
                </div>

                <form onSubmit={sendInvites} style={{ display: "grid", gap: 10 }}>
                  <div>
                    <label className="form-label">
                      Email addresses (comma or newline separated)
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
                    <label className="form-label">Personal note (optional)</label>
                    <input
                      className="form-control"
                      placeholder="Be ready 5 minutes early…"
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
                    Also email all registered participants ({room.participantCount || 0})
                  </label>
                  <div className="contest-actions-row" style={{ marginBottom: 0 }}>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={sendingInvite}
                    >
                      {sendingInvite ? "Sending…" : "Send beautiful HTML invites"}
                    </button>
                  </div>
                  <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
                    Emails include the room code, secret join code, schedule, and a
                    one-click lobby link. Uses your configured SMTP (Gmail app password).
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
                <h3>Problems</h3>
              </div>
              <div className="section-body">
                {(detail.problems || []).length === 0 ? (
                  <p className="text-muted">No problems yet.</p>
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
                          <span className="contest-chip">{p.difficulty}</span>{" "}
                          <span className="contest-chip">{p.points} pts</span>
                        </span>
                        {canManage && status !== "COMPLETED" && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => removeProblem(p.problemId)}
                          >
                            Remove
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
                        + Create custom problem
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={addSelectedLibrary}
                        disabled={!Object.keys(selectedLib).length}
                      >
                        Add selected from library ({Object.keys(selectedLib).length})
                      </button>
                    </div>

                    <div>
                      <label className="form-label">Library problems</label>
                      <input
                        className="form-control"
                        placeholder="Search by id, title, or topic…"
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
                            No matching problems (or all already added).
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
                              <span className="contest-chip">{p.difficulty}</span>
                              {selectedLib[p.id] != null && (
                                <input
                                  type="number"
                                  className="form-control"
                                  style={{ width: 72 }}
                                  title="Contest points"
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
                        Custom problems use the same editor as admin (Basic, Starters, Hints,
                        Editorial, Tests).
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="section-card">
              <div className="section-head">
                <h3>Participants</h3>
              </div>
              <div className="section-body">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Score</th>
                      <th>Solved</th>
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
            title="End contest"
            message="End this contest for everyone? This cannot be undone."
            confirmLabel="End contest"
            confirmVariant="danger"
            onConfirm={() => {
              setShowEndModal(false);
              end();
            }}
            onCancel={() => setShowEndModal(false)}
          />
          <ConfirmModal
            show={showDeleteModal}
            title="Delete room"
            message="Delete this contest room permanently? This cannot be undone."
            confirmLabel="Delete"
            confirmVariant="danger"
            onConfirm={() => {
              setShowDeleteModal(false);
              deleteRoom();
            }}
            onCancel={() => setShowDeleteModal(false)}
          />
          <ConfirmModal
            show={showRegenModal}
            title="Regenerate secret code"
            message="Generate a new secret join code? Old codes will stop working immediately."
            confirmLabel="Regenerate"
            confirmVariant="warning"
            onConfirm={regenerateSecret}
            onCancel={() => setShowRegenModal(false)}
          />
        </div>
      </div>
    </>
  );
}
