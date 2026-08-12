import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  guestAssessments,
  getAssessmentSession,
  setAssessmentSession,
} from "../../api/assessmentApi";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

function fmt(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function Countdown({ target }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = useMemo(() => Math.max(0, new Date(target) - now), [target, now]);
  if (diff <= 0) return null;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    <div className="asmt-countdown">
      {d > 0 && <span className="asmt-countdown-block"><span className="asmt-countdown-num">{d}</span><span className="asmt-countdown-label">{t("assessments:countdown_days")}</span></span>}
      <span className="asmt-countdown-block"><span className="asmt-countdown-num">{pad(h)}</span><span className="asmt-countdown-label">{t("assessments:countdown_hrs")}</span></span>
      <span className="asmt-countdown-block"><span className="asmt-countdown-num">{pad(m)}</span><span className="asmt-countdown-label">{t("assessments:countdown_min")}</span></span>
      <span className="asmt-countdown-block"><span className="asmt-countdown-num">{pad(s)}</span><span className="asmt-countdown-label">{t("assessments:countdown_sec")}</span></span>
    </div>
  );
}

export default function WaitingRoom() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [now, setNow] = useState(new Date());
  const [starting, setStarting] = useState(false);

  const refresh = useCallback(async () => {
    const token = getAssessmentSession();
    if (!token) {
      navigate("/assessments/join", { replace: true });
      return;
    }
    const res = await guestAssessments.restore(token);
    const s = res.data?.data;
    setSession(s);
    if (s?.sessionToken) setAssessmentSession(s.sessionToken);
    if (s?.status === "IN_PROGRESS") {
      navigate("/assessments/arena", { replace: true });
    }
    if (
      s?.status === "SUBMITTED" ||
      s?.status === "DISQUALIFIED" ||
      s?.finished
    ) {
      navigate("/assessments/results", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    refresh().catch((e) => {
      notify.error(e.response?.data?.message || t("assessments:session_expired"));
      setAssessmentSession(null);
      navigate("/assessments/join", { replace: true });
    });
    const t = setInterval(() => {
      setNow(new Date());
      refresh().catch(() => {});
    }, 5000);
    return () => clearInterval(t);
  }, [refresh, navigate, t]);

  const a = session?.assessment;
  const windowOpen =
    a?.windowStart &&
    a?.windowEnd &&
    now >= new Date(a.windowStart) &&
    now <= new Date(a.windowEnd);

  const canStart =
    windowOpen &&
    session &&
    !session.finished &&
    session.status !== "DISQUALIFIED" &&
    session.status !== "SUBMITTED";

  const start = async () => {
    try {
      setStarting(true);
      const res = await guestAssessments.start();
      const s = res.data?.data;
      if (s?.sessionToken) setAssessmentSession(s.sessionToken);
      notify.success(t("assessments:started_toast"));
      navigate("/assessments/arena", { replace: true });
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:cannot_start"));
    } finally {
      setStarting(false);
    }
  };

  if (!session) {
    return (
      <div className="asmt-waiting">
        <div className="asmt-waiting-card">
          <p>{t("assessment_page.loading_waiting")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="asmt-waiting">
      <div className="asmt-waiting-card">
        {a?.organizationLogo ? (
          <img
            className="asmt-waiting-logo"
            src={a.organizationLogo}
            alt={a.organizationName}
          />
        ) : (
          <div
            className="asmt-waiting-logo"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              color: a?.primaryColor || "#4f46e5",
            }}
          >
            {(a?.organizationName || "CA").slice(0, 2).toUpperCase()}
          </div>
        )}
        <h1>{a?.name}</h1>
        <p className="asmt-waiting-meta">
          {a?.organizationName}
          <br />
          {t("assessments:waiting_candidate")} <strong>{session.fullName}</strong>
          <br />
          <span className="asmt-brand-line">
            {a?.brandingLine ||
              t("assessments:branding_line", { organization: a?.organizationName })}
          </span>
        </p>

        <div className="asmt-waiting-status">{t("assessments:waiting_for_assessment")}</div>

        <div className="asmt-waiting-times">
          <div>
            <span>{t("assessments:current_time")}</span>
            <strong>{now.toLocaleString()}</strong>
          </div>
          <div>
            <span>{t("assessments:window_start")}</span>
            <strong>{fmt(a?.windowStart)}</strong>
          </div>
          <div>
            <span>{t("assessments:window_end")}</span>
            <strong>{fmt(a?.windowEnd)}</strong>
          </div>
          <div>
            <span>{t("assessments:your_duration")}</span>
            <strong>{t("assessments:waiting_duration", { count: a?.durationMinutes })}</strong>
          </div>
        </div>

        {a?.windowStart && now < new Date(a.windowStart) && (
          <div className="asmt-waiting-countdown-wrap">
            <p className="asmt-countdown-heading">{t("assessments:starts_in")}</p>
            <Countdown target={a.windowStart} />
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary btn-lg w-100"
          disabled={!canStart || starting}
          onClick={start}
        >
          {starting
            ? t("assessments:starting")
            : canStart
              ? t("assessments:start_assessment")
              : windowOpen
                ? t("assessments:not_ready")
                : t("assessments:waiting_for_window")}
        </button>
      </div>
    </div>
  );
}
