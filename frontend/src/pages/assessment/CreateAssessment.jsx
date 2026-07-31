import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import LanguageMultiSelect from "../../components/LanguageMultiSelect";
import AssessmentProblemManager from "../../components/AssessmentProblemManager";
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

function formatDateForDisplay(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
}

function computeWindowDuration(start, end) {
  if (!start || !end) return null;
  try {
    const s = new Date(start);
    const e = new Date(end);
    const diffMs = e - s;
    if (diffMs <= 0) return null;
    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.round((diffMs % 3600000) / 60000);
    if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h`;
    return `${minutes}m`;
  } catch { return null; }
}

const DEFAULT_WINDOW_START = toLocalInputValue(new Date());
const _windowEnd = new Date();
_windowEnd.setHours(_windowEnd.getHours() + 3);
const DEFAULT_WINDOW_END_3H = toLocalInputValue(_windowEnd);

function localToApi(local) {
  if (!local) return null;
  return local.length === 16 ? `${local}:00` : local;
}

const INITIAL_FORM = {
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
};

const STEPS = [
  { key: "details", label: "Details" },
  { key: "timing", label: "Timing & Rules" },
  { key: "problems", label: "Problems" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

export default function CreateAssessment() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [problems, setProblems] = useState([]);
  const [selected, setSelected] = useState([]);
  const [customDrafts, setCustomDrafts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api
      .get("/problems")
      .then((res) => setProblems(res.data?.data || res.data || []))
      .catch(() => notify.error("Could not load problems"));
  }, []);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validateStep = (s) => {
    const errs = {};
    if (s === 0) {
      if (!form.organizationName.trim()) errs.organizationName = "Required";
      if (!form.name.trim()) errs.name = "Required";
    }
    if (s === 1) {
      if (!form.allowedLanguages.length) errs.allowedLanguages = "Select at least one";
      if (!form.windowStart) errs.windowStart = "Required";
      if (!form.windowEnd) errs.windowEnd = "Required";
      if (form.windowStart && form.windowEnd && new Date(form.windowEnd) <= new Date(form.windowStart)) {
        errs.windowEnd = "Must be after window start";
      }
      if (!form.durationMinutes || form.durationMinutes < 1) errs.durationMinutes = "Min 1 minute";
      if (!form.maxParticipants || form.maxParticipants < 1) errs.maxParticipants = "Min 1";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const nextStep = () => {
    if (!validateStep(step)) {
      notify.error("Please fix the highlighted fields");
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  const submit = async () => {
    if (!form.organizationName.trim() || !form.name.trim()) {
      notify.error("Complete the required fields before publishing");
      setStep(0);
      return;
    }
    try {
      setSaving(true);
      const selectedIds = selected.map((s) => s.problemId);
      const selectedPoints = selected.map((s) => s.points ?? 100);
      const res = await assessments.create({
        ...form,
        windowStart: localToApi(form.windowStart),
        windowEnd: localToApi(form.windowEnd),
        durationMinutes: Number(form.durationMinutes),
        maxParticipants: Number(form.maxParticipants),
        winnerCount: Number(form.winnerCount),
        problemIds: selectedIds.length ? selectedIds : undefined,
        problemPoints: selectedIds.length ? selectedPoints : undefined,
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
      notify.success("Assessment created successfully");
      navigate(`/assessments/${created.id}/problems`);
    } catch (err) {
      notify.error(err.response?.data?.message || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="asmt-create-steps">
      {STEPS.map((s, i) => (
        <div
          key={s.key}
          className={`asmt-create-step ${i === step ? "is-active" : ""} ${i < step ? "is-done" : ""}`}
          onClick={() => { if (i < step) setStep(i); }}
        >
          <div className="asmt-create-step-num">{i < step ? "✓" : i + 1}</div>
          <span className="asmt-create-step-label">{s.label}</span>
        </div>
      ))}
    </div>
  );

  const renderStepContent = () => {
    switch (step) {
      case 0:
        return (
          <>
            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">🏢</span>Organization branding</h2>
              <div className="asmt-form-row">
                <div className={`asmt-field ${errors.organizationName ? "has-error" : ""}`}>
                  <label className="form-label">Organization name *</label>
                  <input className="form-control" placeholder="e.g. TCS" value={form.organizationName} onChange={(e) => set("organizationName", e.target.value)} />
                  {errors.organizationName && <span className="field-error">Required</span>}
                </div>
                <div className="asmt-field">
                  <label className="form-label">Primary color</label>
                  <input type="color" className="form-control asmt-color-pick" style={{ height: 48, padding: 4 }} value={form.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} />
                </div>
              </div>
              <div className="asmt-form-row" style={{ marginTop: "var(--space-4)" }}>
                <div className="asmt-field">
                  <label className="form-label">Logo URL</label>
                  <input className="form-control" placeholder="https://example.com/logo.png" value={form.organizationLogo} onChange={(e) => set("organizationLogo", e.target.value)} />
                </div>
                <div className="asmt-field">
                  <label className="form-label">Website</label>
                  <input className="form-control" placeholder="https://company.com" value={form.organizationWebsite} onChange={(e) => set("organizationWebsite", e.target.value)} />
                </div>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">📋</span>Assessment details</h2>
              <div className={`asmt-field ${errors.name ? "has-error" : ""}`}>
                <label className="form-label">Assessment name *</label>
                <input className="form-control" placeholder="e.g. TCS Digital Hiring Challenge 2027" value={form.name} onChange={(e) => set("name", e.target.value)} />
                {errors.name && <span className="field-error">Required</span>}
              </div>
              <div className="asmt-field" style={{ marginTop: "var(--space-4)" }}>
                <label className="form-label">Description</label>
                <textarea className="form-control" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </div>
              <div className="asmt-form-row three" style={{ marginTop: "var(--space-4)" }}>
                <div className="asmt-field">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.assessmentType} onChange={(e) => set("assessmentType", e.target.value)}>
                    <option value="CAMPUS_DRIVE">Campus Drive</option>
                    <option value="HACKATHON">Hackathon</option>
                    <option value="INTERNAL_TEST">Internal Test</option>
                    <option value="PRACTICE_CONTEST">Practice Contest</option>
                  </select>
                </div>
                <div className="asmt-field">
                  <label className="form-label">Access type</label>
                  <select className="form-select" value={form.accessType} onChange={(e) => set("accessType", e.target.value)}>
                    <option value="INVITATION_ONLY">Invitation Only</option>
                    <option value="PRIVATE">Private</option>
                    <option value="PUBLIC">Public</option>
                  </select>
                </div>
                <div className="asmt-field">
                  <label className="form-label">Recruitment year</label>
                  <input className="form-control" value={form.recruitmentYear} onChange={(e) => set("recruitmentYear", e.target.value)} />
                </div>
              </div>
            </section>
          </>
        );

      case 1:
        return (
          <>
            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">⏱️</span>Timing</h2>
              <div className="asmt-timing-info">
                <div className="asmt-timing-info-icon">ℹ️</div>
                <div>
                  <strong>Assessment window</strong> — candidates may join anytime within this range.{" "}
                  <strong>Personal duration</strong> — each candidate gets their own countdown from the moment they start.
                </div>
              </div>
              {form.windowStart && form.windowEnd && (
                <div className="asmt-timeline-bar">
                  <div className="asmt-timeline-start">
                    <span className="asmt-timeline-label">Start</span>
                    <span className="asmt-timeline-date">{formatDateForDisplay(form.windowStart)}</span>
                  </div>
                  <div className="asmt-timeline-track">
                    <div className="asmt-timeline-fill" />
                    <span className="asmt-timeline-dur">{computeWindowDuration(form.windowStart, form.windowEnd)}</span>
                  </div>
                  <div className="asmt-timeline-end">
                    <span className="asmt-timeline-label">End</span>
                    <span className="asmt-timeline-date">{formatDateForDisplay(form.windowEnd)}</span>
                  </div>
                </div>
              )}
              <div className="asmt-timing-grid">
                <div className={`asmt-field ${errors.windowStart ? "has-error" : ""}`}>
                  <label className="form-label">Window start *</label>
                  <input type="datetime-local" className="form-control" value={form.windowStart} onChange={(e) => set("windowStart", e.target.value)} />
                  {errors.windowStart && <span className="field-error">{errors.windowStart}</span>}
                </div>
                <div className={`asmt-field ${errors.windowEnd ? "has-error" : ""}`}>
                  <label className="form-label">Window end *</label>
                  <input type="datetime-local" className="form-control" value={form.windowEnd} onChange={(e) => set("windowEnd", e.target.value)} />
                  {errors.windowEnd && <span className="field-error">{errors.windowEnd}</span>}
                </div>
                <div className={`asmt-field ${errors.durationMinutes ? "has-error" : ""}`}>
                  <label className="form-label">Personal duration *</label>
                  <select className="form-select" value={form.durationMinutes} onChange={(e) => set("durationMinutes", Number(e.target.value))}>
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>{d} minutes</option>
                    ))}
                  </select>
                  {errors.durationMinutes && <span className="field-error">Select a duration</span>}
                </div>
                <div className={`asmt-field ${errors.maxParticipants ? "has-error" : ""}`}>
                  <label className="form-label">Max participants *</label>
                  <input type="number" min={1} className="form-control" value={form.maxParticipants} onChange={(e) => set("maxParticipants", e.target.value)} />
                  {errors.maxParticipants && <span className="field-error">Must be at least 1</span>}
                </div>
                <div className="asmt-field">
                  <label className="form-label">Winner count</label>
                  <select className="form-select" value={form.winnerCount} onChange={(e) => set("winnerCount", Number(e.target.value))}>
                    {WINNER_OPTIONS.map((w) => (
                      <option key={w} value={w}>Top {w}</option>
                    ))}
                  </select>
                </div>
                <div className="asmt-field">
                  <label className="form-label">Support contact</label>
                  <input className="form-control" placeholder="hr@company.com" value={form.supportContact} onChange={(e) => set("supportContact", e.target.value)} />
                </div>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">💻</span>Allowed languages</h2>
              <LanguageMultiSelect value={form.allowedLanguages} onChange={(v) => set("allowedLanguages", v)} />
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">🔒</span>Security & leaderboard</h2>
              <div className="asmt-check-row">
                <label><input type="checkbox" checked={form.antiCheatEnabled} onChange={(e) => set("antiCheatEnabled", e.target.checked)} /> Anti-cheat</label>
                <label><input type="checkbox" checked={form.fullscreenRequired} onChange={(e) => set("fullscreenRequired", e.target.checked)} /> Fullscreen required</label>
                <label><input type="checkbox" checked={form.showLeaderboardLive} onChange={(e) => set("showLeaderboardLive", e.target.checked)} /> Live leaderboard</label>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">📖</span>Instructions & rules</h2>
              <div className="asmt-field">
                <label className="form-label">Instructions</label>
                <textarea className="form-control" rows={4} value={form.instructions} onChange={(e) => set("instructions", e.target.value)} />
              </div>
              <div className="asmt-field" style={{ marginTop: "var(--space-4)" }}>
                <label className="form-label">Rules text</label>
                <textarea className="form-control" rows={5} value={form.rulesText} onChange={(e) => set("rulesText", e.target.value)} />
              </div>
            </section>
          </>
        );

      case 2:
        return (
          <section className="asmt-form-section">
            <h2><span className="asmt-section-icon">📝</span>Problems</h2>
            <AssessmentProblemManager
              libraryProblems={problems}
              selected={selected}
              onSelectedChange={setSelected}
              customDrafts={customDrafts}
              onCustomDraftsChange={setCustomDrafts}
              mode="create"
              busy={saving}
            />
          </section>
        );

      case 3:
        return (
          <section className="asmt-form-section">
            <h2><span className="asmt-section-icon">📋</span>Review assessment</h2>
            <div className="asmt-review-grid">
              <div className="asmt-review-card">
                <h3>Organization</h3>
                <p><strong>Name:</strong> {form.organizationName || "—"}</p>
                <p><strong>Website:</strong> {form.organizationWebsite || "—"}</p>
                <p><strong>Recruitment year:</strong> {form.recruitmentYear}</p>
                <p><strong>Primary color:</strong> <span className="asmt-review-swatch" style={{ background: form.primaryColor }} /> {form.primaryColor}</p>
              </div>
              <div className="asmt-review-card">
                <h3>Assessment</h3>
                <p><strong>Name:</strong> {form.name || "—"}</p>
                <p><strong>Type:</strong> {form.assessmentType}</p>
                <p><strong>Access:</strong> {form.accessType}</p>
                <p><strong>Description:</strong> {form.description || "—"}</p>
              </div>
              <div className="asmt-review-card">
                <h3>Timing</h3>
                <p><strong>Window:</strong> {formatDateForDisplay(form.windowStart)} → {formatDateForDisplay(form.windowEnd)}</p>
                <p><strong>Duration:</strong> {form.durationMinutes} min</p>
                <p><strong>Max participants:</strong> {form.maxParticipants}</p>
                <p><strong>Winner count:</strong> Top {form.winnerCount}</p>
              </div>
              <div className="asmt-review-card">
                <h3>Settings</h3>
                <p><strong>Languages:</strong> {form.allowedLanguages.join(", ")}</p>
                <p><strong>Anti-cheat:</strong> {form.antiCheatEnabled ? "Yes" : "No"}</p>
                <p><strong>Fullscreen:</strong> {form.fullscreenRequired ? "Yes" : "No"}</p>
                <p><strong>Live leaderboard:</strong> {form.showLeaderboardLive ? "Yes" : "No"}</p>
              </div>
              <div className="asmt-review-card">
                <h3>Problems ({selected.length + customDrafts.length})</h3>
                {selected.length === 0 && customDrafts.length === 0 ? (
                  <p className="text-muted">No problems selected</p>
                ) : (
                  <>
                    {selected.map((s, i) => (
                      <div key={i} className="asmt-review-problem"><span>{i + 1}.</span> {s.title} <span className="text-muted">({s.points ?? 100} pts)</span></div>
                    ))}
                    {customDrafts.map((d, i) => (
                      <div key={d._key} className="asmt-review-problem"><span>{selected.length + i + 1}.</span> {d.title} <span className="text-muted">(custom, {d.points ?? 100} pts)</span></div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </section>
        );

      case 4:
        return (
          <section className="asmt-form-section asmt-publish-section">
            <div className="asmt-publish-graphic">🚀</div>
            <h2 style={{ textAlign: "center", marginBottom: "var(--space-2)" }}>Ready to launch</h2>
            <p style={{ textAlign: "center", color: "var(--text-muted)", marginBottom: "var(--space-5)" }}>
              Your assessment "{form.name}" will be created with {selected.length + customDrafts.length} problem(s).
              Candidates will receive invitations with a unique code to join.
            </p>
            <div className="asmt-publish-checklist">
              <div className="asmt-publish-check-item"><span className="asmt-publish-check-icon">✓</span> Organization branding configured</div>
              <div className="asmt-publish-check-item"><span className="asmt-publish-check-icon">✓</span> Assessment details filled</div>
              <div className="asmt-publish-check-item"><span className="asmt-publish-check-icon">✓</span> Timing and rules set</div>
              <div className="asmt-publish-check-item">
                <span className={`asmt-publish-check-icon ${selected.length + customDrafts.length > 0 ? "" : "asmt-publish-check-warn"}`}>
                  {selected.length + customDrafts.length > 0 ? "✓" : "!"}
                </span>
                {selected.length + customDrafts.length > 0 ? `${selected.length + customDrafts.length} problem(s) selected` : "No problems selected (candidates will see an empty assessment)"}
              </div>
            </div>
          </section>
        );

      default:
        return null;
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
                  Step {step + 1} of {STEPS.length}: {STEPS[step].label}
                </p>
              </div>
            </div>

            {renderStepIndicator()}

            <div className="asmt-create-content">
              {renderStepContent()}
            </div>

            <div className="asmt-create-nav">
              {step > 0 && (
                <button type="button" className="btn btn-outline-secondary" onClick={prevStep} disabled={saving}>
                  ← Back
                </button>
              )}
              <div style={{ flex: 1 }} />
              {step < 3 && (
                <button type="button" className="btn btn-primary" onClick={nextStep}>
                  Continue →
                </button>
              )}
              {step === 3 && (
                <button type="button" className="btn btn-primary" onClick={() => setStep(4)}>
                  Continue →
                </button>
              )}
              {step === 4 && (
                <>
                  <button type="button" className="btn btn-outline-secondary" onClick={prevStep} disabled={saving}>
                    ← Back
                  </button>
                  <button type="button" className="btn btn-success btn-lg" onClick={submit} disabled={saving}>
                    {saving ? "Creating…" : "🚀 Create assessment"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
