import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  "join_step_welcome",
  "join_step_details",
  "join_step_verify",
  "join_step_system",
  "join_step_network",
  "join_step_camera",
  "join_step_instructions",
  "join_step_rules",
  "join_step_ready",
];

function runSystemChecks(t) {
  const warnings = [];
  const online = typeof navigator !== "undefined" ? navigator.onLine : true;
  if (!online) warnings.push(t("assessments:join_warn_offline"));

  const fullscreenSupported =
    typeof document !== "undefined" &&
    !!(
      document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen
    );
  if (!fullscreenSupported) warnings.push(t("assessments:join_warn_fullscreen"));

  const w = window.screen?.width || 0;
  const h = window.screen?.height || 0;
  if (w < 1024 || h < 600) {
    warnings.push(t("assessments:join_warn_resolution", { width: w, height: h }));
  }

  try {
    if (!(navigator.clipboard || document.execCommand)) {
      warnings.push(t("assessments:join_warn_clipboard"));
    }
  } catch {
    warnings.push(t("assessments:join_warn_clipboard"));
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
  const { t } = useTranslation();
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
      notify.error(t("assessments:join_enter_code"));
      return;
    }
    try {
      setLoading(true);
      const res = await guestAssessments.byCode(code.trim());
      setInfo(res.data?.data);
      setStep(1);
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:join_not_found"));
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.secretCode.trim()) {
      notify.error(t("assessments:join_fields_required"));
      return;
    }
    try {
      setLoading(true);
      const joinCode = info?.publicCode || code.trim();
      const res = await guestAssessments.register(joinCode, form);
      const s = res.data?.data;
      setAssessmentSession(s.sessionToken);
      notify.success(t("assessments:join_verified"));
      setStep(3);
      setChecks(runSystemChecks(t));
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:join_verification_failed"));
    } finally {
      setLoading(false);
    }
  };

  const goReady = () => {
    if (!agreed) {
      notify.error(t("assessments:join_accept_rules"));
      return;
    }
    navigate("/assessments/waiting");
  };

  const stepTitle = t(`assessments:${STEPS[step] || "join_step_join"}`);

  const content = useMemo(() => {
    switch (step) {
      case 0:
        return (
          <>
            <h2>{t("assessments:join_step_welcome")}</h2>
            <p className="lead">
              {t("assessments:join_enter_desc_a")}{" "}
              <strong>{t("assessments:join_not")}</strong>{" "}
              {t("assessments:join_enter_desc_b")}
            </p>
            <label className="form-label">{t("assessments:join_code_label")}</label>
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
                {loading ? t("assessments:looking_up") : t("assessments:join_continue")}
              </button>
            </div>
          </>
        );
      case 1:
        return (
          <>
            <h2>{t("assessments:join_details_title")}</h2>
            <p className="lead">
              {info?.name} · {info?.organizationName}
            </p>
            <div className="mb-3">
              <label className="form-label">{t("assessments:join_full_name")} *</label>
              <input
                className="form-control"
                value={form.fullName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, fullName: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("assessments:join_college")}</label>
              <input
                className="form-control"
                value={form.college}
                onChange={(e) =>
                  setForm((f) => ({ ...f, college: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("assessments:join_phone_optional")}</label>
              <input
                className="form-control"
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
              />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("assessments:join_resume_optional")}</label>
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
                {t("assessments:back")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(2)}
              >
                {t("assessments:join_next")}
              </button>
            </div>
          </>
        );
      case 2:
        return (
          <>
            <h2>{t("assessments:join_verify_title")}</h2>
            <p className="lead">
              {t("assessments:join_verify_desc")}
            </p>
            <div className="mb-3">
              <label className="form-label">{t("assessments:join_email_req")} *</label>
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
              <label className="form-label">{t("assessments:join_secret_code_req")} *</label>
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
                {t("assessments:back")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={register}
                disabled={loading}
              >
                {loading ? t("assessments:join_verifying") : t("assessments:verify_continue")}
              </button>
            </div>
          </>
        );
      case 3: {
        const c = checks || runSystemChecks(t);
        return (
          <>
            <h2>{t("assessments:join_system_title")}</h2>
            <p className="lead">{t("assessments:join_system_desc")}</p>
            <ul className="asmt-check-list">
              <li>
                <span className="asmt-check-ok">✓</span> {t("assessments:join_js_enabled")}
              </li>
              <li>
                <span className={c.fullscreenSupported ? "asmt-check-ok" : "asmt-check-warn"}>
                  {c.fullscreenSupported ? "✓" : "!"}
                </span>
                {t("assessments:join_fullscreen_support")}
              </li>
              <li>
                <span className="asmt-check-ok">✓</span>
                {t("assessments:join_resolution", { width: c.screenWidth, height: c.screenHeight })}
              </li>
              <li>
                <span className="asmt-check-ok">✓</span> {t("assessments:join_browser_ready")}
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
                  setChecks(runSystemChecks(t));
                  setStep(4);
                }}
              >
                {t("assessments:join_next")}
              </button>
            </div>
          </>
        );
      }
      case 4:
        return (
          <>
            <h2>{t("assessments:join_network_title")}</h2>
            <p className="lead">{t("assessments:join_network_desc")}</p>
            <ul className="asmt-check-list">
              <li>
                <span
                  className={
                    navigator.onLine ? "asmt-check-ok" : "asmt-check-warn"
                  }
                >
                  {navigator.onLine ? "✓" : "!"}
                </span>
                {navigator.onLine ? t("assessments:join_online") : t("assessments:join_offline")}
              </li>
            </ul>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(3)}
              >
                {t("assessments:back")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(5)}
              >
                {t("assessments:join_next")}
              </button>
            </div>
          </>
        );
      case 5:
        return (
          <>
            <h2>{t("assessments:join_camera_title")}</h2>
            <p className="lead">
              {t("assessments:join_camera_desc_a")}{" "}
              <strong>{t("assessments:join_future_enhancement")}</strong>
              {t("assessments:join_camera_desc_b")}
            </p>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(4)}
              >
                {t("assessments:back")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(6)}
              >
                {t("assessments:join_skip_next")}
              </button>
            </div>
          </>
        );
      case 6:
        return (
          <>
            <h2>{t("assessments:join_instructions_title")}</h2>
            <div className="asmt-rules">
              {info?.instructions ||
                t("assessments:join_instructions_fallback")}
            </div>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(5)}
              >
                {t("assessments:back")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(7)}
              >
                {t("assessments:join_next")}
              </button>
            </div>
          </>
        );
      case 7:
        return (
          <>
            <h2>{t("assessments:join_rules_title")}</h2>
            <div className="asmt-rules">
              {info?.rulesText || t("assessments:join_default_rules")}
            </div>
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                style={{ marginTop: 4 }}
              />
              <span>{t("assessments:join_agree_rules")}</span>
            </label>
            <div className="asmt-wizard-actions">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setStep(6)}
              >
                {t("assessments:back")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep(8)}
                disabled={!agreed}
              >
                {t("assessments:join_accept_continue")}
              </button>
            </div>
          </>
        );
      case 8:
        return (
          <>
            <h2>{t("assessments:join_step_ready")}</h2>
            <p className="lead">
              {t("assessments:join_ready_desc")}
            </p>
            <ul className="asmt-check-list">
              <li>
                <span className="asmt-check-ok">✓</span> {t("assessments:join_identity_verified")}
              </li>
              <li>
                <span className="asmt-check-ok">✓</span> {t("assessments:join_system_checked")}
              </li>
              <li>
                <span className="asmt-check-ok">✓</span> {t("assessments:join_rules_accepted")}
              </li>
            </ul>
            <div className="asmt-wizard-actions">
              <button type="button" className="btn btn-primary" onClick={goReady}>
                {t("assessments:join_waiting_room")}
              </button>
            </div>
          </>
        );
      default:
        return null;
    }
  }, [step, code, form, info, loading, agreed, checks, t]);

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
                  t("assessments:branding_line", { organization: info.organizationName })}
              </p>
            </>
          )}
          {!info && <h1>{t("assessments:join_title")}</h1>}
        </div>

        <div className="asmt-steps" aria-label={t("assessments:join_step_aria", { current: step + 1, label: stepTitle })}>
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`asmt-step-dot ${i === step ? "active" : ""} ${
                i < step ? "done" : ""
              }`}
              title={t(`assessments:${s}`)}
            />
          ))}
        </div>

        <div className="asmt-wizard-card">{content}</div>

        <p style={{ textAlign: "center", marginTop: 20 }}>
          <Link to="/" className="btn-link">
            {t("assessments:codearena_home_back")}
          </Link>
        </p>
      </div>
    </div>
  );
}
