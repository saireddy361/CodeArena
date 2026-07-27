import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Logo from "../../components/Logo";
import ThemeToggle from "../../components/ThemeToggle";
import {
  guestAssessments,
  setAssessmentSession,
  getAssessmentSession,
} from "../../api/assessmentApi";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

const STEPS = [
  "Welcome",
  "Details",
  "Verify",
  "System",
  "Network",
  "Camera",
  "Instructions",
  "Rules",
  "Ready",
];

const DEFAULT_RULES = `No tab switching
No browser refresh
No multiple windows
No copy paste
No developer tools
Timer cannot be paused
Second violation submits assessment automatically`;

function runSystemChecks() {
  const warnings = [];
  const online = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!online) warnings.push("You appear offline");

  const fullscreenSupported =
    typeof document !== "undefined" &&
    !!(
      document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen
    );
  if (!fullscreenSupported) warnings.push("Fullscreen API not supported");

  const w = window.screen?.width || 0;
  const h = window.screen?.height || 0;
  if (w < 1024 || h < 600) {
    warnings.push(`Low resolution (${w}×${h}). Prefer ≥1024×768`);
  }

  try {
    if (!(navigator.clipboard || document.execCommand)) {
      warnings.push("Clipboard APIs limited");
    }
  } catch {
    warnings.push("Clipboard APIs limited");
  }

  return {
    javascriptEnabled: true,
    online,
    fullscreenSupported,
    screenWidth: w,
    screenHeight: h,
    userAgent: navigator.userAgent,
    warnings,
    ready: online && warnings.length < 3,
  };
}

export default function JoinAssessment() {
  const { code: codeParam } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [code, setCode] = useState(() => codeParam || "");
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [checks, setChecks] = useState(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    secretCode: "",
    college: "",
    phone: "",
    resumeUrl: "",
  });

  useEffect(() => {
    let cancelled = false;
    if (!codeParam) return undefined;

    guestAssessments
      .byCode(codeParam)
      .then((r) => {
        if (!cancelled) setInfo(r.data?.data);
      })
      .catch(() => {});

    const token = getAssessmentSession();
    if (token) {
      guestAssessments
        .restore(token)
        .then((r) => {
          if (cancelled) return;
          const s = r.data?.data;
          if (s?.sessionToken) {
            setAssessmentSession(s.sessionToken);
            if (s.status === "IN_PROGRESS") {
              navigate("/assessments/arena", { replace: true });
            } else if (s.status === "WAITING" || s.status === "REGISTERED") {
              navigate("/assessments/waiting", { replace: true });
            }
          }
        })
        .catch(() => setAssessmentSession(null));
    }
    return () => {
      cancelled = true;
    };
  }, [codeParam, navigate]);

  const primary = info?.primaryColor || "#4f46e5";

  const loadByCode = async () => {
    if (!code.trim()) {
      notify.error("Enter assessment join code");
      return;
    }
    try {
      setLoading(true);
      const res = await guestAssessments.byCode(code.trim());
      setInfo(res.data?.data);
      setStep(1);
    } catch (e) {
      notify.error(e.response?.data?.message || "Assessment not found");
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.secretCode.trim()) {
      notify.error("Name, email, and secret code are required");
      return;
    }
    try {
      setLoading(true);
      const joinCode = info?.publicCode || code.trim();
      const res = await guestAssessments.register(joinCode, form);
      const s = res.data?.data;
      setAssessmentSession(s.sessionToken);
      notify.success("Verified — continue the pre-assessment wizard");
      setStep(3);
      setChecks(runSystemChecks());
    } catch (e) {
      notify.error(e.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const goReady = () => {
    if (!agreed) {
      notify.error("Please accept the rules");
      return;
    }
    navigate("/assessments/waiting");
  };

  const stepTitle = STEPS[step] || "Join";

  const content = useMemo(() => {
    switch (step) {
      case 0:
        return (
          <>
            <h2>Welcome</h2>
            <p className="lead">
              Enter the assessment join code from your invitation email. You do{" "}
              <strong>not</strong> need a CodeArena account.
            </p>
            <label className="form-label">Join code</label>
            <input
              className="form-control"
              placeholder="ASMT-……"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={loadByCode}
                disabled={loading}
              >
                {loading ? "Looking up…" : "Continue"}
              </button>
            </div>
          </>
        );
      case 1:
        return (
          <>
            <h2>Personal details</h2>
            <p className="lead">
              {info?.name} · {info?.organizationName}
            </p>
            <div className="mb-3">
              <label className="form-label">Full name *</label>
              <input
                className="form-control"
                value={form.fullName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, fullName: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">College</label>
              <input
                className="form-control"
                value={form.college}
                onChange={(e) =>
                  setForm((f) => ({ ...f, college: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Phone (optional)</label>
              <input
                className="form-control"
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Resume URL (optional)</label>
              <input
                className="form-control"
                placeholder="https://…"
                value={form.resumeUrl}
                onChange={(e) =>
                  setForm((f) => ({ ...f, resumeUrl: e.target.value }))
                }
              />
            </div>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(0)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(2)}
              >
                Next
              </button>
            </div>
          </>
        );
      case 2:
        return (
          <>
            <h2>Verify email & secret code</h2>
            <p className="lead">
              Email must match your invitation. Secret code is unique to you —
              never share it.
            </p>
            <div className="mb-3">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-control"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Secret code *</label>
              <input
                className="form-control"
                placeholder="4G9P-81XQ"
                value={form.secretCode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, secretCode: e.target.value }))
                }
              />
            </div>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(1)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={register}
                disabled={loading}
              >
                {loading ? "Verifying…" : "Verify & continue"}
              </button>
            </div>
          </>
        );
      case 3: {
        const c = checks || runSystemChecks();
        return (
          <>
            <h2>System compatibility</h2>
            <p className="lead">Automatic checks for a secure assessment.</p>
            <ul className="asmt-check-list">
              <li>
                <span className="asmt-check-ok">✓</span> JavaScript enabled
              </li>
              <li>
                <span className={c.fullscreenSupported ? "asmt-check-ok" : "asmt-check-warn"}>
                  {c.fullscreenSupported ? "✓" : "!"}
                </span>
                Fullscreen support
              </li>
              <li>
                <span className="asmt-check-ok">✓</span>
                Resolution {c.screenWidth}×{c.screenHeight}
              </li>
              <li>
                <span className="asmt-check-ok">✓</span> Browser ready
              </li>
            </ul>
            {c.warnings?.length > 0 && (
              <div className="alert alert-warning">
                {c.warnings.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
            )}
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setChecks(runSystemChecks());
                  setStep(4);
                }}
              >
                Next
              </button>
            </div>
          </>
        );
      }
      case 4:
        return (
          <>
            <h2>Internet check</h2>
            <p className="lead">Stable connectivity is required for submissions.</p>
            <ul className="asmt-check-list">
              <li>
                <span
                  className={
                    navigator.onLine ? "asmt-check-ok" : "asmt-check-warn"
                  }
                >
                  {navigator.onLine ? "✓" : "!"}
                </span>
                {navigator.onLine ? "Online" : "Offline — reconnect before starting"}
              </li>
            </ul>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(3)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(5)}
              >
                Next
              </button>
            </div>
          </>
        );
      case 5:
        return (
          <>
            <h2>Camera & microphone</h2>
            <p className="lead">
              Webcam proctoring is a <strong>future enhancement</strong>. You can
              continue without camera access for now.
            </p>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(4)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(6)}
              >
                Skip / Next
              </button>
            </div>
          </>
        );
      case 6:
        return (
          <>
            <h2>Instructions</h2>
            <div className="asmt-rules">
              {info?.instructions ||
                "Read each problem carefully. Run samples before submitting. Your personal timer starts when you click Start Assessment."}
            </div>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(5)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(7)}
              >
                Next
              </button>
            </div>
          </>
        );
      case 7:
        return (
          <>
            <h2>Rules</h2>
            <div className="asmt-rules">
              {info?.rulesText || DEFAULT_RULES}
            </div>
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                style={{ marginTop: 4 }}
              />
              <span>I agree to the assessment rules and anti-cheat policy.</span>
            </label>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(6)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(8)}
                disabled={!agreed}
              >
                Accept & continue
              </button>
            </div>
          </>
        );
      case 8:
        return (
          <>
            <h2>Ready</h2>
            <p className="lead">
              You will enter the waiting room. When the assessment window is open,
              start your personal timer from there.
            </p>
            <ul className="asmt-check-list">
              <li>
                <span className="asmt-check-ok">✓</span> Identity verified
              </li>
              <li>
                <span className="asmt-check-ok">✓</span> System checked
              </li>
              <li>
                <span className="asmt-check-ok">✓</span> Rules accepted
              </li>
            </ul>
            <div className="asmt-wizard-actions">
              <button type="button" className="btn btn-primary" onClick={goReady}>
                Join waiting room
              </button>
            </div>
          </>
        );
      default:
        return null;
    }
  }, [step, code, form, info, loading, agreed, checks]);

  return (
    <div className="asmt-wizard">
      <div style={{ position: "fixed", top: 16, right: 16, zIndex: 10 }}>
        <ThemeToggle />
      </div>
      <div className="asmt-wizard-inner">
        <div className="asmt-wizard-brand">
          <Logo size={40} showWordmark wordmarkSize="md" />
          {info && (
            <>
              <h1 style={{ color: primary }}>{info.name}</h1>
              <p>
                {info.brandingLine ||
                  `Powered by CodeArena · In association with ${info.organizationName}`}
              </p>
            </>
          )}
          {!info && <h1>Join assessment</h1>}
        </div>

        <div className="asmt-steps" aria-label={`Step ${step + 1}: ${stepTitle}`}>
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`asmt-step-dot ${i === step ? "active" : ""} ${
                i < step ? "done" : ""
              }`}
              title={s}
            />
          ))}
        </div>

        <div className="asmt-wizard-card">{content}</div>

        <p style={{ textAlign: "center", marginTop: 20 }}>
          <Link to="/" className="btn-link">
            ← CodeArena home
          </Link>
        </p>
      </div>
    </div>
  );
}
