import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import LanguageMultiSelect from "../../components/LanguageMultiSelect";
import ProblemModal from "../../components/ProblemModal";
import {
  assessments,
  DURATION_OPTIONS,
  WINNER_OPTIONS,
} from "../../api/assessmentApi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

function toLocalInputValue(d) {
  const date = d instanceof Date ? d : new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const DEFAULT_WINDOW_START = toLocalInputValue(new Date());
const _windowEnd = new Date();
_windowEnd.setHours(_windowEnd.getHours() + 3);
const DEFAULT_WINDOW_END_3H = toLocalInputValue(_windowEnd);

/** datetime-local → Spring LocalDateTime (yyyy-MM-dd'T'HH:mm:ss) */
function localToApi(local) {
  if (!local) return null;
  return local.length === 16 ? `${local}:00` : local;
}

export default function CreateAssessment() {
  const navigate = useNavigate();
  const [problems, setProblems] = useState([]);
  const [selected, setSelected] = useState({});
  const [customDrafts, setCustomDrafts] = useState([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    organizationName: "",
    organizationLogo: "",
    organizationWebsite: "",
    primaryColor: "#4f46e5",
    name: "",
    description: "",
    assessmentType: "CAMPUS_DRIVE",
    accessType: "INVITATION_ONLY",
    windowStart: DEFAULT_WINDOW_START,
    windowEnd: DEFAULT_WINDOW_END_3H,
    durationMinutes: 60,
    maxParticipants: 200,
    winnerCount: 3,
    allowedLanguages: ["Java", "Python", "C++", "C", "JavaScript"],
    antiCheatEnabled: true,
    fullscreenRequired: true,
    showLeaderboardLive: false,
    recruitmentYear: String(new Date().getFullYear()),
    instructions:
      "Join with the email and secret code from your invitation. Do not share your code.",
    rulesText:
      "No tab switching\nNo browser refresh\nNo multiple windows\nNo copy paste\nNo developer tools\nTimer cannot be paused\nSecond violation submits assessment automatically",
    supportContact: "",
  });

  useEffect(() => {
    api
      .get("/problems")
      .then((res) => setProblems(res.data?.data || res.data || []))
      .catch(() => notify.error("Could not load problems"));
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
      notify.error("Title and description are required");
      return;
    }
    const samples = problem.sampleTests || [];
    if (!samples.length && !problem.sampleInput) {
      notify.error("Add at least one sample test case");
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
    notify.success(`Custom problem “${problem.title}” added to draft`);
  };

  const removeCustom = (key) => {
    setCustomDrafts((d) => d.filter((x) => x._key !== key));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.organizationName.trim() || !form.name.trim()) {
      notify.error("Organization name and assessment name are required");
      return;
    }
    if (!form.allowedLanguages.length) {
      notify.error("Select at least one language");
      return;
    }
    const problemIds = Object.keys(selected).map(Number);
    const problemPoints = problemIds.map((id) => selected[id] || 100);

    try {
      setSaving(true);
      const res = await assessments.create({
        ...form,
        windowStart: localToApi(form.windowStart),
        windowEnd: localToApi(form.windowEnd),
        durationMinutes: Number(form.durationMinutes),
        maxParticipants: Number(form.maxParticipants),
        winnerCount: Number(form.winnerCount),
        problemIds: problemIds.length ? problemIds : undefined,
        problemPoints: problemIds.length ? problemPoints : undefined,
      });
      const created = res.data?.data;
      if (created?.id && customDrafts.length) {
        for (const draft of customDrafts) {
          await api.post(`/assessments/${created.id}/problems/custom`, {
            title: draft.title,
            difficulty: draft.difficulty || "EASY",
            points: draft.points,
            description: draft.description,
            inputFormat: draft.inputFormat,
            outputFormat: draft.outputFormat,
            constraints: draft.constraints,
            sampleInput: draft.sampleInput,
            sampleOutput: draft.sampleOutput,
            topics: draft.topics,
            starterCodeJava: draft.starterCodeJava,
            starterCodePython: draft.starterCodePython,
            starterCodeCpp: draft.starterCodeCpp,
            starterCodeC: draft.starterCodeC,
            starterCodeJavascript: draft.starterCodeJavascript,
            hint1: draft.hint1,
            hint2: draft.hint2,
            hint3: draft.hint3,
            editorialExplanation: draft.editorialExplanation,
            editorialAlgorithm: draft.editorialAlgorithm,
            editorialComplexity: draft.editorialComplexity,
            editorialSolution: draft.editorialSolution,
            editorialFailThreshold: draft.editorialFailThreshold ?? 3,
            sampleTests: (draft.sampleTests || []).map((t) => ({
              input: t.input || "",
              expectedOutput: t.expectedOutput || t.output || "",
            })),
            hiddenTests: (draft.hiddenTests || []).map((t) => ({
              input: t.input || "",
              expectedOutput: t.expectedOutput || t.output || "",
            })),
          });
        }
      }
      notify.success(
        customDrafts.length
          ? `Assessment created with ${customDrafts.length} custom problem(s)`
          : "Assessment created"
      );
      navigate(`/assessments/${created.id}/host`);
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
          <div className="asmt-page">
            <div className="asmt-page-head">
              <div>
                <h1 className="page-title">Create assessment</h1>
                <p className="page-subtitle">
                  Organization branding, assessment window, personal duration,
                  and anti-cheat settings.
                </p>
              </div>
            </div>

            <form className="asmt-form" onSubmit={submit}>
            <section className="asmt-form-section">
              <h2>Organization branding</h2>
              <div className="asmt-form-row">
                <div>
                  <label className="form-label">Organization name *</label>
                  <input
                    className="form-control"
                    placeholder="e.g. TCS"
                    value={form.organizationName}
                    onChange={(e) => set("organizationName", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Primary color</label>
                  <input
                    type="color"
                    className="form-control"
                    style={{ height: 44, padding: 4 }}
                    value={form.primaryColor}
                    onChange={(e) => set("primaryColor", e.target.value)}
                  />
                </div>
              </div>
              <div className="asmt-form-row" style={{ marginTop: 12 }}>
                <div>
                  <label className="form-label">Logo URL (optional)</label>
                  <input
                    className="form-control"
                    placeholder="https://…"
                    value={form.organizationLogo}
                    onChange={(e) => set("organizationLogo", e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Website (optional)</label>
                  <input
                    className="form-control"
                    placeholder="https://…"
                    value={form.organizationWebsite}
                    onChange={(e) => set("organizationWebsite", e.target.value)}
                  />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <label className="form-label">Recruitment year</label>
                <input
                  className="form-control"
                  value={form.recruitmentYear}
                  onChange={(e) => set("recruitmentYear", e.target.value)}
                />
              </div>
            </section>

            <section className="asmt-form-section">
              <h2>Assessment details</h2>
              <div>
                <label className="form-label">Assessment name *</label>
                <input
                  className="form-control"
                  placeholder="e.g. TCS Digital Hiring Challenge 2027"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  required
                />
              </div>
              <div style={{ marginTop: 12 }}>
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </div>
              <div className="asmt-form-row three" style={{ marginTop: 12 }}>
                <div>
                  <label className="form-label">Type</label>
                  <select
                    className="form-select"
                    value={form.assessmentType}
                    onChange={(e) => set("assessmentType", e.target.value)}
                  >
                    <option value="CAMPUS_DRIVE">Campus Drive</option>
                    <option value="HACKATHON">Hackathon</option>
                    <option value="INTERNAL_TEST">Internal Test</option>
                    <option value="PRACTICE_CONTEST">Practice Contest</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Access type</label>
                  <select
                    className="form-select"
                    value={form.accessType}
                    onChange={(e) => set("accessType", e.target.value)}
                  >
                    <option value="INVITATION_ONLY">Invitation Only</option>
                    <option value="PRIVATE">Private</option>
                    <option value="PUBLIC">Public</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Support contact</label>
                  <input
                    className="form-control"
                    placeholder="hr@company.com"
                    value={form.supportContact}
                    onChange={(e) => set("supportContact", e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2>Timing</h2>
              <p className="text-muted" style={{ marginTop: 0, fontSize: 14 }}>
                <strong>Assessment window</strong> — candidates may join anytime
                in this range. <strong>Personal duration</strong> — each
                candidate gets their own countdown from the moment they start
                (e.g. join 11:40 → ends 12:40 for 60 min).
              </p>
              <div className="asmt-form-row">
                <div>
                  <label className="form-label">Window start</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={form.windowStart}
                    onChange={(e) => set("windowStart", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Window end</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={form.windowEnd}
                    onChange={(e) => set("windowEnd", e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="asmt-form-row three" style={{ marginTop: 12 }}>
                <div>
                  <label className="form-label">Personal duration</label>
                  <select
                    className="form-select"
                    value={form.durationMinutes}
                    onChange={(e) =>
                      set("durationMinutes", Number(e.target.value))
                    }
                  >
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d} minutes
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Max participants</label>
                  <input
                    type="number"
                    min={1}
                    className="form-control"
                    value={form.maxParticipants}
                    onChange={(e) => set("maxParticipants", e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Winner count</label>
                  <select
                    className="form-select"
                    value={form.winnerCount}
                    onChange={(e) => set("winnerCount", Number(e.target.value))}
                  >
                    {WINNER_OPTIONS.map((w) => (
                      <option key={w} value={w}>
                        Top {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2>Allowed languages</h2>
              <LanguageMultiSelect
                value={form.allowedLanguages}
                onChange={(v) => set("allowedLanguages", v)}
              />
            </section>

            <section className="asmt-form-section">
              <h2>Security & leaderboard</h2>
              <div className="asmt-check-row">
                <label>
                  <input
                    type="checkbox"
                    checked={form.antiCheatEnabled}
                    onChange={(e) => set("antiCheatEnabled", e.target.checked)}
                  />
                  Anti-cheat
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={form.fullscreenRequired}
                    onChange={(e) =>
                      set("fullscreenRequired", e.target.checked)
                    }
                  />
                  Fullscreen required
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={form.showLeaderboardLive}
                    onChange={(e) =>
                      set("showLeaderboardLive", e.target.checked)
                    }
                  />
                  Live leaderboard visibility
                </label>
              </div>
              <div style={{ marginTop: 14 }}>
                <label className="form-label">Instructions</label>
                <textarea
                  className="form-control"
                  rows={6}
                  value={form.instructions}
                  onChange={(e) => set("instructions", e.target.value)}
                />
              </div>
              <div style={{ marginTop: 12 }}>
                <label className="form-label">Rules text</label>
                <textarea
                  className="form-control"
                  rows={8}
                  value={form.rulesText}
                  onChange={(e) => set("rulesText", e.target.value)}
                />
              </div>
            </section>

            <section className="asmt-form-section">
              <h2>Problems (optional now)</h2>
              <p className="text-muted" style={{ marginTop: 0, fontSize: 14 }}>
                Select library problems or add your own custom problems before creating the assessment.
              </p>
              <div className="asmt-problem-pick">
                {(Array.isArray(problems) ? problems : []).slice(0, 80).map(
                  (p) => (
                    <label key={p.id}>
                      <input
                        type="checkbox"
                        checked={selected[p.id] != null}
                        onChange={() => toggleProblem(p.id)}
                      />
                      <span>
                        {p.title}{" "}
                        <span className="text-muted">
                          ({p.difficulty})
                        </span>
                      </span>
                    </label>
                  )
                )}
              </div>
              <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowCustomModal(true)}
                >
                  + Create custom problem
                </button>
              </div>
              {customDrafts.length > 0 && (
                <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
                  <div style={{ fontWeight: 700 }}>Custom problems draft ({customDrafts.length})</div>
                  {customDrafts.map((p) => (
                    <div key={p._key} className="section-card" style={{ padding: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <div>
                          <strong>{p.title}</strong>
                          <div className="text-muted" style={{ fontSize: 12 }}>
                            {p.difficulty} · {p.points ?? "—"} pts
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => removeCustom(p._key)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="asmt-page-actions" style={{ marginTop: 4 }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? "Creating…" : "Create assessment"}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => navigate("/assessments")}
              >
                Cancel
              </button>
            </div>
            </form>
          </div>
        </div>
      </div>
      <ProblemModal
        show={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onSave={onCustomSave}
      />
    </>
  );
}
