import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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

function normalizeVerification(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const data = payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)
    ? payload.data
    : payload;
  const verified = data.verifiedCreator ?? data.verifiedOrganization ?? data.organizationVerified ?? false;
  return {
    ...data,
    verifiedCreator: Boolean(verified),
    verifiedOrganization: Boolean(verified),
    organizationVerified: Boolean(verified),
  };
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
  { key: "details", labelKey: "create_step_details" },
  { key: "timing", labelKey: "create_step_timing" },
  { key: "problems", labelKey: "create_step_problems" },
  { key: "review", labelKey: "create_step_review" },
  { key: "publish", labelKey: "create_step_publish" },
];

export default function CreateAssessment() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [problems, setProblems] = useState([]);
  const [selected, setSelected] = useState([]);
  const [customDrafts, setCustomDrafts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});
  const [verification, setVerification] = useState(null);
  const [verificationLoading, setVerificationLoading] = useState(true);

  useEffect(() => {
    api
      .get("/problems")
      .then((res) => setProblems(res.data?.data || res.data || []))
      .catch(() => notify.error(t("assessments:could_not_load_problems")));

    assessments.verification()
      .then((res) => {
        const payload = res?.data?.data ?? res?.data ?? null;
        setVerification(normalizeVerification(payload));
      })
      .catch(() => setVerification(null))
      .finally(() => setVerificationLoading(false));
  }, [t]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validateStep = (s) => {
    const errs = {};
    if (s === 0) {
      if (!form.organizationName.trim()) errs.organizationName = t("assessment_page.required");
      if (!form.name.trim()) errs.name = t("assessment_page.required");
    }
    if (s === 1) {
      if (!form.allowedLanguages.length) errs.allowedLanguages = t("assessments:create_select_at_least_one");
      if (!form.windowStart) errs.windowStart = t("assessment_page.required");
      if (!form.windowEnd) errs.windowEnd = t("assessment_page.required");
      if (form.windowStart && form.windowEnd && new Date(form.windowEnd) <= new Date(form.windowStart)) {
        errs.windowEnd = t("assessments:create_must_be_after_start");
      }
      if (!form.durationMinutes || form.durationMinutes < 1) errs.durationMinutes = t("assessments:create_min_1_minute");
      if (!form.maxParticipants || form.maxParticipants < 1) errs.maxParticipants = t("assessments:create_min_1");
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const nextStep = () => {
    if (!validateStep(step)) {
      notify.error(t("assessments:create_fix_fields"));
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  const submit = async () => {
    if (!form.organizationName.trim() || !form.name.trim()) {
      notify.error(t("assessments:create_complete_required"));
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
      notify.success(t("assessments:created_success"));
      if (verification && !verification.verifiedCreator) {
        notify.info(t("assessments:verification_required_desc"));
        navigate("/assessments");
      } else {
        navigate(`/assessments/${created.id}/problems`);
      }
    } catch (err) {
      notify.error(err.response?.data?.message || t("assessments:create_failed"));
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
          <span className="asmt-create-step-label">{t(`assessments:${s.labelKey}`)}</span>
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
              <h2><span className="asmt-section-icon">🏢</span>{t("assessment_page.org_branding")}</h2>
              <div className="asmt-form-row">
                <div className={`asmt-field ${errors.organizationName ? "has-error" : ""}`}>
                  <label className="form-label">{t("assessment_page.org_name")}</label>
                  <input className="form-control" placeholder={t("assessments:create_org_name_placeholder")} value={form.organizationName} onChange={(e) => set("organizationName", e.target.value)} />
                  {errors.organizationName && <span className="field-error">{t("assessment_page.required")}</span>}
                </div>
                <div className="asmt-field">
                  <label className="form-label">{t("assessment_page.primary_color")}</label>
                  <input type="color" className="form-control asmt-color-pick" style={{ height: 48, padding: 4 }} value={form.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} />
                </div>
              </div>
              <div className="asmt-form-row" style={{ marginTop: "var(--space-4)" }}>
                <div className="asmt-field">
                  <label className="form-label">{t("assessment_page.logo_url")}</label>
                  <input className="form-control" placeholder="https://example.com/logo.png" value={form.organizationLogo} onChange={(e) => set("organizationLogo", e.target.value)} />
                </div>
                <div className="asmt-field">
                  <label className="form-label">{t("assessment_page.website")}</label>
                  <input className="form-control" placeholder="https://company.com" value={form.organizationWebsite} onChange={(e) => set("organizationWebsite", e.target.value)} />
                </div>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">📋</span>{t("assessment_page.details")}</h2>
              <div className={`asmt-field ${errors.name ? "has-error" : ""}`}>
                <label className="form-label">{t("assessment_page.name")}</label>
                <input className="form-control" placeholder={t("assessments:create_name_placeholder")} value={form.name} onChange={(e) => set("name", e.target.value)} />
                {errors.name && <span className="field-error">{t("assessment_page.required")}</span>}
              </div>
              <div className="asmt-field" style={{ marginTop: "var(--space-4)" }}>
                <label className="form-label">{t("assessment_page.description")}</label>
                <textarea className="form-control" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </div>
              <div className="asmt-form-row three" style={{ marginTop: "var(--space-4)" }}>
                <div className="asmt-field">
                  <label className="form-label">{t("assessment_page.type")}</label>
                  <select className="form-select" value={form.assessmentType} onChange={(e) => set("assessmentType", e.target.value)}>
                    <option value="CAMPUS_DRIVE">{t("assessment_page.campus_drive")}</option>
                    <option value="HACKATHON">{t("assessment_page.hackathon")}</option>
                    <option value="INTERNAL_TEST">{t("assessment_page.internal_test")}</option>
                    <option value="PRACTICE_CONTEST">{t("assessment_page.practice_contest")}</option>
                  </select>
                </div>
                <div className="asmt-field">
                  <label className="form-label">{t("assessment_page.access_type")}</label>
                  <select className="form-select" value={form.accessType} onChange={(e) => set("accessType", e.target.value)}>
                    <option value="INVITATION_ONLY">{t("assessment_page.invitation_only")}</option>
                    <option value="PRIVATE">{t("assessment_page.private")}</option>
                    <option value="PUBLIC">{t("assessment_page.public")}</option>
                  </select>
                </div>
                <div className="asmt-field">
                  <label className="form-label">{t("assessment_page.recruitment_year")}</label>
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
              <h2><span className="asmt-section-icon">⏱️</span>{t("assessment_page.timing")}</h2>
              <div className="asmt-timing-info">
                <div className="asmt-timing-info-icon">ℹ️</div>
                <div>
                  <strong>{t("assessment_page.window")}</strong> — {t("assessments:create_window_desc")}{" "}
                  <strong>{t("assessment_page.personal_duration")}</strong> — {t("assessments:create_duration_desc")}
                </div>
              </div>
              {form.windowStart && form.windowEnd && (
                <div className="asmt-timeline-bar">
                  <div className="asmt-timeline-start">
                    <span className="asmt-timeline-label">{t("assessment_page.start")}</span>
                    <span className="asmt-timeline-date">{formatDateForDisplay(form.windowStart)}</span>
                  </div>
                  <div className="asmt-timeline-track">
                    <div className="asmt-timeline-fill" />
                    <span className="asmt-timeline-dur">{computeWindowDuration(form.windowStart, form.windowEnd)}</span>
                  </div>
                  <div className="asmt-timeline-end">
                    <span className="asmt-timeline-label">{t("assessment_page.end")}</span>
                    <span className="asmt-timeline-date">{formatDateForDisplay(form.windowEnd)}</span>
                  </div>
                </div>
              )}
              <div className="asmt-timing-grid">
                <div className={`asmt-field ${errors.windowStart ? "has-error" : ""}`}>
                  <label className="form-label">{t("assessments:window_start_req")}</label>
                  <input type="datetime-local" className="form-control" value={form.windowStart} onChange={(e) => set("windowStart", e.target.value)} />
                  {errors.windowStart && <span className="field-error">{errors.windowStart}</span>}
                </div>
                <div className={`asmt-field ${errors.windowEnd ? "has-error" : ""}`}>
                  <label className="form-label">{t("assessments:window_end_req")}</label>
                  <input type="datetime-local" className="form-control" value={form.windowEnd} onChange={(e) => set("windowEnd", e.target.value)} />
                  {errors.windowEnd && <span className="field-error">{errors.windowEnd}</span>}
                </div>
                <div className={`asmt-field ${errors.durationMinutes ? "has-error" : ""}`}>
                  <label className="form-label">{t("assessments:personal_duration_req")}</label>
                  <select className="form-select" value={form.durationMinutes} onChange={(e) => set("durationMinutes", Number(e.target.value))}>
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>{t("assessments:minutes_option", { count: d })}</option>
                    ))}
                  </select>
                  {errors.durationMinutes && <span className="field-error">{t("assessments:select_duration")}</span>}
                </div>
                <div className={`asmt-field ${errors.maxParticipants ? "has-error" : ""}`}>
                  <label className="form-label">{t("assessments:max_participants_req")}</label>
                  <input type="number" min={1} className="form-control" value={form.maxParticipants} onChange={(e) => set("maxParticipants", e.target.value)} />
                  {errors.maxParticipants && <span className="field-error">{t("assessments:must_be_at_least_1")}</span>}
                </div>
                <div className="asmt-field">
                  <label className="form-label">{t("assessments:winner_count")}</label>
                  <select className="form-select" value={form.winnerCount} onChange={(e) => set("winnerCount", Number(e.target.value))}>
                    {WINNER_OPTIONS.map((w) => (
                      <option key={w} value={w}>{t("assessments:top_n", { count: w })}</option>
                    ))}
                  </select>
                </div>
                <div className="asmt-field">
                  <label className="form-label">{t("assessments:support_contact")}</label>
                  <input className="form-control" placeholder="hr@company.com" value={form.supportContact} onChange={(e) => set("supportContact", e.target.value)} />
                </div>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">💻</span>{t("assessment_page.allowed_languages")}</h2>
              <LanguageMultiSelect value={form.allowedLanguages} onChange={(v) => set("allowedLanguages", v)} />
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">🔒</span>{t("assessments:security_leaderboard")}</h2>
              <div className="asmt-check-row">
                <label><input type="checkbox" checked={form.antiCheatEnabled} onChange={(e) => set("antiCheatEnabled", e.target.checked)} /> {t("assessments:anti_cheat")}</label>
                <label><input type="checkbox" checked={form.fullscreenRequired} onChange={(e) => set("fullscreenRequired", e.target.checked)} /> {t("assessments:fullscreen_required")}</label>
                <label><input type="checkbox" checked={form.showLeaderboardLive} onChange={(e) => set("showLeaderboardLive", e.target.checked)} /> {t("assessment_page.live_leaderboard")}</label>
              </div>
            </section>

            <section className="asmt-form-section">
              <h2><span className="asmt-section-icon">📖</span>{t("assessment_page.instructions")}</h2>
              <div className="asmt-field">
                <label className="form-label">{t("assessment_page.instructions_label")}</label>
                <textarea className="form-control" rows={4} value={form.instructions} onChange={(e) => set("instructions", e.target.value)} />
              </div>
              <div className="asmt-field" style={{ marginTop: "var(--space-4)" }}>
                <label className="form-label">{t("assessments:rules_text")}</label>
                <textarea className="form-control" rows={5} value={form.rulesText} onChange={(e) => set("rulesText", e.target.value)} />
              </div>
            </section>
          </>
        );

      case 2:
        return (
          <section className="asmt-form-section">
            <h2><span className="asmt-section-icon">📝</span>{t("assessment_page.problems")}</h2>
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
            <h2><span className="asmt-section-icon">📋</span>{t("assessments:review_assessment")}</h2>
            <div className="asmt-review-grid">
              <div className="asmt-review-card">
                <h3>{t("assessment_page.organization")}</h3>
                <p><strong>{t("assessments:review_name")}</strong> {form.organizationName || "—"}</p>
                <p><strong>{t("assessments:review_website")}</strong> {form.organizationWebsite || "—"}</p>
                <p><strong>{t("assessments:review_recruitment_year")}</strong> {form.recruitmentYear}</p>
                <p><strong>{t("assessments:review_primary_color")}</strong> <span className="asmt-review-swatch" style={{ background: form.primaryColor }} /> {form.primaryColor}</p>
              </div>
              <div className="asmt-review-card">
                <h3>{t("assessments:review_assessment_label")}</h3>
                <p><strong>{t("assessments:review_name")}</strong> {form.name || "—"}</p>
                <p><strong>{t("assessments:review_type")}</strong> {form.assessmentType}</p>
                <p><strong>{t("assessments:review_access")}</strong> {form.accessType}</p>
                <p><strong>{t("assessments:review_description")}</strong> {form.description || "—"}</p>
              </div>
              <div className="asmt-review-card">
                <h3>{t("assessment_page.timing")}</h3>
                <p><strong>{t("assessments:review_window")}</strong> {formatDateForDisplay(form.windowStart)} → {formatDateForDisplay(form.windowEnd)}</p>
                <p><strong>{t("assessments:review_duration")}</strong> {form.durationMinutes} min</p>
                <p><strong>{t("assessments:review_max_participants")}</strong> {form.maxParticipants}</p>
                <p><strong>{t("assessments:review_winner_count")}</strong> {t("assessments:top_n", { count: form.winnerCount })}</p>
              </div>
              <div className="asmt-review-card">
                <h3>{t("assessments:security_leaderboard")}</h3>
                <p><strong>{t("assessments:review_languages")}</strong> {form.allowedLanguages.join(", ")}</p>
                <p><strong>{t("assessments:review_anti_cheat")}</strong> {form.antiCheatEnabled ? t("assessment_page.yes") : t("assessment_page.no")}</p>
                <p><strong>{t("assessments:review_fullscreen")}</strong> {form.fullscreenRequired ? t("assessment_page.yes") : t("assessment_page.no")}</p>
                <p><strong>{t("assessments:review_live_leaderboard")}</strong> {form.showLeaderboardLive ? t("assessment_page.yes") : t("assessment_page.no")}</p>
              </div>
              <div className="asmt-review-card">
                <h3>{t("assessments:review_problems", { count: selected.length + customDrafts.length })}</h3>
                {selected.length === 0 && customDrafts.length === 0 ? (
                  <p className="text-muted">{t("assessments:no_problems_selected")}</p>
                ) : (
                  <>
                    {selected.map((s, i) => (
                      <div key={i} className="asmt-review-problem"><span>{i + 1}.</span> {s.title} <span className="text-muted">{t("assessments:create_pts_suffix", { points: s.points ?? 100 })}</span></div>
                    ))}
                    {customDrafts.map((d, i) => (
                      <div key={d._key} className="asmt-review-problem"><span>{selected.length + i + 1}.</span> {d.title} <span className="text-muted">{t("assessments:create_custom_suffix", { points: d.points ?? 100 })}</span></div>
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
            <h2 style={{ textAlign: "center", marginBottom: "var(--space-2)" }}>{t("assessments:ready_to_launch")}</h2>
            <p style={{ textAlign: "center", color: "var(--text-muted)", marginBottom: "var(--space-5)" }}>
              {t("assessments:publish_desc", { name: form.name, count: selected.length + customDrafts.length })}
            </p>
            <div className="asmt-publish-checklist">
              <div className="asmt-publish-check-item"><span className="asmt-publish-check-icon">✓</span> {t("assessments:publish_org_configured")}</div>
              <div className="asmt-publish-check-item"><span className="asmt-publish-check-icon">✓</span> {t("assessments:publish_details_filled")}</div>
              <div className="asmt-publish-check-item"><span className="asmt-publish-check-icon">✓</span> {t("assessments:publish_timing_set")}</div>
              <div className="asmt-publish-check-item">
                <span className={`asmt-publish-check-icon ${selected.length + customDrafts.length > 0 ? "" : "asmt-publish-check-warn"}`}>
                  {selected.length + customDrafts.length > 0 ? "✓" : "!"}
                </span>
                {selected.length + customDrafts.length > 0 ? t("assessments:publish_problems_selected", { count: selected.length + customDrafts.length }) : t("assessments:publish_no_problems")}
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
                <h1 className="page-title">{t("assessments:create_title")}</h1>
                <p className="page-subtitle">
                  {t("assessments:create_step_of", {
                    current: step + 1,
                    total: STEPS.length,
                    label: t(`assessments:${STEPS[step].labelKey}`),
                  })}
                </p>
              </div>
            </div>

            {renderStepIndicator()}

            {!verificationLoading && verification && !verification.verifiedCreator && (
              <div className="asmt-banner" style={{ marginBottom: "var(--space-4)" }}>
                <span className="asmt-banner-icon">📝</span>
                <span>
                  <strong>{t("assessments:verification_required")}</strong> — {t("assessments:verification_required_desc")}
                </span>
              </div>
            )}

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
