import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ProblemModal from "../../components/ProblemModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

function toCustomPayload(problem) {
  const samples = problem.sampleTests || [];
  const hidden = problem.hiddenTests || [];
  return {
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
  };
}

export default function CreateRoom() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [problems, setProblems] = useState([]);
  const [selected, setSelected] = useState({});
  const [customDrafts, setCustomDrafts] = useState([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    roomType: "PUBLIC",
    accessCode: "",
    generateSecretCode: true,
    scheduleEnabled: false,
    startTime: "",
    durationMinutes: 60,
    maxParticipants: 50,
    winnerCount: 3,
    allowLateJoin: false,
    showLeaderboardLive: true,
    fullscreenMode: true,
    antiCheatEnabled: true,
    autoSubmitOnEnd: true,
    allowedLanguages: "Java,Python,C++,C,JavaScript",
  });

  useEffect(() => {
    api
      .get("/problems")
      .then((res) => setProblems(res.data?.data || []))
      .catch(() => notify.error(t("contests.create.load_problems_failed")));
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleProblem = (id) => {
    setSelected((s) => {
      const next = { ...s };
      if (next[id] != null) delete next[id];
      else next[id] = 100;
      return next;
    });
  };

  const onCustomSave = (problem) => {
    if (!problem.title?.trim() || !problem.description?.trim()) {
      notify.error(t("contests.lobby.title_desc_required"));
      return;
    }
    const samples = problem.sampleTests || [];
    if (!samples.length && !problem.sampleInput) {
      notify.error(t("contests.lobby.sample_required"));
      return;
    }
    setCustomDrafts((d) => [
      ...d,
      {
        ...problem,
        _key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
    ]);
    setShowCustomModal(false);
    notify.success(t("contests.create.custom_added", { title: problem.title }));
  };

  const removeCustom = (key) => {
    setCustomDrafts((d) => d.filter((x) => x._key !== key));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify.error(t("contests.create.name_required"));
      return;
    }
    if (
      form.roomType === "PRIVATE" &&
      !form.generateSecretCode &&
      !form.accessCode.trim()
    ) {
      notify.error(t("contests.create.private_secret_required"));
      return;
    }
    if (form.scheduleEnabled && !form.startTime) {
      notify.error(t("contests.create.pick_start"));
      return;
    }
    if (form.scheduleEnabled && form.startTime) {
      const when = new Date(form.startTime);
      if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now() - 60_000) {
        notify.error(t("contests.create.start_future"));
        return;
      }
    }
    const problemIds = Object.keys(selected).map(Number);
    if (!problemIds.length && !customDrafts.length) {
      notify.error(t("contests.create.problem_required"));
      return;
    }
    try {
      setSaving(true);
      // datetime-local → ISO local without timezone (backend LocalDateTime)
      const startTime =
        form.scheduleEnabled && form.startTime
          ? form.startTime.length === 16
            ? `${form.startTime}:00`
            : form.startTime
          : null;
      const res = await api.post("/rooms", {
        name: form.name,
        description: form.description,
        roomType: form.roomType,
        accessCode: form.accessCode.trim() || undefined,
        generateSecretCode: form.generateSecretCode,
        durationMinutes: Number(form.durationMinutes),
        maxParticipants: Number(form.maxParticipants),
        winnerCount: Number(form.winnerCount),
        allowLateJoin: form.allowLateJoin,
        showLeaderboardLive: form.showLeaderboardLive,
        fullscreenMode: form.fullscreenMode,
        antiCheatEnabled: form.antiCheatEnabled,
        autoSubmitOnEnd: form.autoSubmitOnEnd,
        allowedLanguages: form.allowedLanguages,
        startTime,
        problemIds,
        problemPoints: selected,
      });
      const room = res.data?.data;
      if (!room?.id) {
        throw new Error("Room create returned no id");
      }

      // Attach custom problems (full admin-style payload)
      for (const draft of customDrafts) {
        await api.post(`/rooms/${room.id}/problems/custom`, toCustomPayload(draft));
      }

      const secretHint = room.accessCode
        ? ` · secret ${room.accessCode}`
        : "";
      notify.success(
        `Room ${room.roomCode} created${secretHint}` +
          (form.scheduleEnabled ? " · scheduled" : "") +
          (customDrafts.length
            ? ` with ${customDrafts.length} custom problem(s)`
            : "")
      );
      navigate(`/contests/${room.id}`);
    } catch (err) {
      notify.error(err.response?.data?.message || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">Create Contest Room</h1>
          <p className="page-subtitle">
            Schedule a contest, auto-generate a unique secret join code, and email
            invites from the lobby. You host the room — you are not a participant.
          </p>

          <form onSubmit={submit} className="section-card">
            <div className="section-body" style={{ display: "grid", gap: 14 }}>
              <div>
                <label className="form-label">Contest name</label>
                <input
                  className="form-control"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Backend Interview Round 1"
                  required
                />
              </div>
              <div>
                <label className="form-label">Description / rules</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Rules, languages, notes for participants…"
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: 12,
                }}
              >
                <div>
                  <label className="form-label">Room type</label>
                  <select
                    className="form-control"
                    value={form.roomType}
                    onChange={(e) => set("roomType", e.target.value)}
                  >
                    <option value="PUBLIC">Public</option>
                    <option value="PRIVATE">Private</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Duration (min)</label>
                  <input
                    type="number"
                    min={5}
                    className="form-control"
                    value={form.durationMinutes}
                    onChange={(e) => set("durationMinutes", e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Max participants</label>
                  <input
                    type="number"
                    min={2}
                    className="form-control"
                    value={form.maxParticipants}
                    onChange={(e) => set("maxParticipants", e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Winner count</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    className="form-control"
                    value={form.winnerCount}
                    onChange={(e) => set("winnerCount", e.target.value)}
                  />
                </div>
              </div>

              {/* Schedule + secret join code */}
              <div
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: 14,
                  padding: 14,
                  display: "grid",
                  gap: 12,
                  background: "var(--card-bg, transparent)",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  Schedule &amp; secret join code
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
                    checked={form.scheduleEnabled}
                    onChange={(e) => set("scheduleEnabled", e.target.checked)}
                  />
                  Schedule automatic start
                </label>
                {form.scheduleEnabled && (
                  <div>
                    <label className="form-label">Start date &amp; time</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.startTime}
                      onChange={(e) => set("startTime", e.target.value)}
                      required={form.scheduleEnabled}
                    />
                    <p className="text-muted" style={{ fontSize: 12, margin: "6px 0 0" }}>
                      The room becomes <strong>SCHEDULED</strong> and starts automatically
                      at this time (server clock). Participants can join the lobby early.
                    </p>
                  </div>
                )}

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
                    checked={form.generateSecretCode}
                    onChange={(e) => set("generateSecretCode", e.target.checked)}
                  />
                  Auto-generate unique secret join code
                </label>
                {!form.generateSecretCode && (
                  <div>
                    <label className="form-label">Custom secret join code</label>
                    <input
                      className="form-control"
                      value={form.accessCode}
                      onChange={(e) => set("accessCode", e.target.value)}
                      placeholder="e.g. SK-MYTEAM1"
                    />
                  </div>
                )}
                <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
                  Participants need the room code (e.g. CA-123456) plus this secret to join.
                  You can email both from the lobby after creation.
                </p>
              </div>

              <div>
                <label className="form-label">Allowed languages (comma-separated)</label>
                <input
                  className="form-control"
                  value={form.allowedLanguages}
                  onChange={(e) => set("allowedLanguages", e.target.value)}
                />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                {[
                  ["allowLateJoin", "Allow late join"],
                  ["showLeaderboardLive", "Live leaderboard"],
                  ["fullscreenMode", "Fullscreen mode"],
                  ["antiCheatEnabled", "Anti-cheat"],
                  ["autoSubmitOnEnd", "Auto-submit on time end"],
                ].map(([key, label]) => (
                  <label
                    key={key}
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
                      checked={!!form[key]}
                      onChange={(e) => set(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>

              {/* Custom problems */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 8,
                  }}
                >
                  <label className="form-label" style={{ margin: 0 }}>
                    Custom problems ({customDrafts.length})
                  </label>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowCustomModal(true)}
                  >
                    + Create custom problem
                  </button>
                </div>
                {customDrafts.length === 0 ? (
                  <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                    Build full problems (statement, starters, hints, editorial, sample &amp;
                    hidden tests) — same form as admin.
                  </p>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {customDrafts.map((p) => (
                      <li
                        key={p._key}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                          padding: "10px 0",
                          borderBottom: "1px solid var(--border)",
                          fontWeight: 600,
                        }}
                      >
                        <span>
                          {p.title}{" "}
                          <span className="contest-chip">{p.difficulty}</span>
                          {p.points != null && p.points !== "" && (
                            <span className="contest-chip">{p.points} pts</span>
                          )}
                          <span className="contest-chip">
                            {(p.sampleTests || []).length} sample /{" "}
                            {(p.hiddenTests || []).length} hidden
                          </span>
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => removeCustom(p._key)}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Library problems */}
              <div>
                <label className="form-label">
                  Library problems ({Object.keys(selected).length} selected)
                </label>
                <div
                  style={{
                    maxHeight: 280,
                    overflow: "auto",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    padding: 8,
                  }}
                >
                  {problems.slice(0, 100).map((p) => (
                    <label
                      key={p.id}
                      style={{
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        padding: "8px 6px",
                        borderBottom: "1px solid var(--border)",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selected[p.id] != null}
                        onChange={() => toggleProblem(p.id)}
                      />
                      <span style={{ flex: 1, fontWeight: 600 }}>
                        {p.id}. {p.title}
                      </span>
                      <span className="contest-chip">{p.difficulty}</span>
                      {selected[p.id] != null && (
                        <input
                          type="number"
                          className="form-control"
                          style={{ width: 80 }}
                          value={selected[p.id]}
                          onChange={(e) =>
                            setSelected((s) => ({
                              ...s,
                              [p.id]: Number(e.target.value) || 0,
                            }))
                          }
                          title="Points"
                        />
                      )}
                    </label>
                  ))}
                </div>
              </div>

              <div className="contest-actions-row">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Creating…" : "Create room"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate("/contests")}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>

          <ProblemModal
            show={showCustomModal}
            onClose={() => setShowCustomModal(false)}
            onSave={onCustomSave}
            initialData={null}
          />
        </div>
      </div>
    </>
  );
}
