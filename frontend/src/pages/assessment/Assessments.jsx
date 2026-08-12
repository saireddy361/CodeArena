import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { assessments } from "../../api/assessmentApi";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

function formatDate(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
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

function AssessmentCard({ a, host, onCreateSubmit }) {
  const { t } = useTranslation();
  const statusColors = {
    DRAFT: "badge-muted",
    SUBMITTED_FOR_REVIEW: "badge-info",
    APPROVED: "badge-success",
    REJECTED: "badge-error",
    SCHEDULED: "badge-warning",
    RUNNING: "badge-success",
    COMPLETED: "badge-info",
    CANCELLED: "badge-error",
  };

  const statusIcons = {
    DRAFT: "📝",
    SUBMITTED_FOR_REVIEW: "⏳",
    APPROVED: "✅",
    REJECTED: "⚠️",
    SCHEDULED: "📅",
    RUNNING: "▶",
    COMPLETED: "✅",
    CANCELLED: "❌",
  };

  const statusLabels = {
    DRAFT: t("assessments.status_draft"),
    SUBMITTED_FOR_REVIEW: t("assessments:status_submitted_review"),
    APPROVED: t("assessments:status_approved"),
    REJECTED: t("assessments:status_rejected"),
    SCHEDULED: t("assessments.status_scheduled"),
    RUNNING: t("assessments.status_running"),
    COMPLETED: t("assessments.status_completed"),
    CANCELLED: t("assessments:status_cancelled"),
  };

  const accessTypeLabels = {
    INVITATION: t("assessment_page.invitation_only"),
    INVITATION_ONLY: t("assessment_page.invitation_only"),
    PRIVATE: t("assessment_page.private"),
    PUBLIC: t("assessment_page.public"),
  };

  const typeLabels = {
    CAMPUS_DRIVE: t("assessment_page.campus_drive"),
    HACKATHON: t("assessment_page.hackathon"),
    INTERNAL_TEST: t("assessment_page.internal_test"),
    PRACTICE_CONTEST: t("assessment_page.practice_contest"),
  };

  const canSubmit = a.status === "DRAFT" || a.status === "REJECTED";

  return (
    <article className="asmt-card">
      <div className="asmt-card-top">
        <span className={`asmt-badge ${statusColors[a.status] || "badge-muted"}`}>
          {statusIcons[a.status] || "📋"} {statusLabels[a.status] || a.status}
        </span>
        <span className="asmt-badge asmt-badge-access">{a.accessType === "INVITATION" ? "🔒" : "🌍"} {accessTypeLabels[a.accessType] || a.accessType}</span>
        <span className="asmt-badge asmt-badge-type">{typeLabels[a.assessmentType] || a.assessmentType}</span>
      </div>

      {a.status === "REJECTED" && a.reviewReason && (
        <div className="asmt-review-note">
          <strong>{t("assessments:reviewer_note")}</strong> {a.reviewReason}
        </div>
      )}

      <h3 className="asmt-card-title">{a.name}</h3>
      <p className="asmt-card-org">{a.organizationName || t("assessment_page.organization")}</p>

      <div className="asmt-card-meta-grid">
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">🕒</span>
          <span>{a.durationMinutes || "—"} min</span>
        </div>
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">👥</span>
          <span>{a.participantCount ?? 0} {t("assessment_page.joined")}</span>
        </div>
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">📚</span>
          <span>{a.problemCount ?? 0} {t("assessment_page.problems_count")}</span>
        </div>
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">🏆</span>
          <span>{a.avgScore ?? "—"} {t("assessment_page.avg")}</span>
        </div>
      </div>

      <div className="asmt-card-date">
        {formatDate(a.windowStart)} → {formatDate(a.windowEnd)}
      </div>

      <div className="asmt-card-actions">
        {host && (
          <>
            <Link to={`/assessments/${a.id}/host`} className="btn btn-primary btn-sm">
              {t("assessment_page.dashboard")}
            </Link>
            <Link to={`/assessments/${a.id}/problems`} className="btn btn-outline-secondary btn-sm">
              {t("assessment_page.manage")}
            </Link>
            <Link to={`/assessments/${a.id}/results`} className="btn btn-outline-secondary btn-sm">
              {t("assessment_page.results")}
            </Link>
            {canSubmit && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => onCreateSubmit(a)}
              >
                {t("assessments:submit_for_review")}
              </button>
            )}
          </>
        )}
        {!host && (
          <Link to={`/assessments/join/${a.publicCode}`} className="btn btn-outline-secondary btn-sm">
            {t("assessment_page.view_details")}
          </Link>
        )}
      </div>
    </article>
  );
}

export default function Assessments() {
  const { t } = useTranslation();
  const [mine, setMine] = useState([]);
  const [pub, setPub] = useState([]);
  const [verification, setVerification] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      assessments.mine().catch(() => ({ data: { data: [] } })),
      assessments.publicList().catch(() => ({ data: { data: [] } })),
      assessments.verification().catch(() => null),
    ])
      .then(([m, p, v]) => {
        setMine(m.data?.data || []);
        setPub(p.data?.data || []);
        const verificationPayload = v?.data?.data ?? v?.data ?? null;
        setVerification(normalizeVerification(verificationPayload));
      })
      .catch(() => notify.error(t("assessment_page.load_failed")))
      .finally(() => setLoading(false));
  }, [t]);

  const handleSubmit = async (a) => {
    setSubmittingId(a.id);
    try {
      const res = await assessments.submitForReview(a.id);
      setMine((prev) =>
        prev.map((x) => (x.id === a.id ? { ...x, status: res.data?.data?.status || "SUBMITTED_FOR_REVIEW" } : x))
      );
      notify.success(t("assessments:submitted_for_review_toast"));
    } catch (err) {
      notify.error(err?.response?.data?.message || t("assessments:could_not_submit_review"));
    } finally {
      setSubmittingId(null);
    }
  };

  const activeCount = mine.filter(a => a.status === "RUNNING" || a.status === "SCHEDULED").length + pub.filter(a => a.status === "RUNNING" || a.status === "SCHEDULED").length;
  const participantCount = [...mine, ...pub].reduce((sum, a) => sum + (a.participantCount || 0), 0);
  const problemCount = [...mine, ...pub].reduce((sum, a) => sum + (a.problemCount || 0), 0);
  const upcomingCount = [...mine, ...pub].filter(a => a.status === "SCHEDULED").length;

  const showReviewHint =
    !verification ||
    (!verification.verifiedCreator && mine.some((a) => a.status === "DRAFT" || a.status === "REJECTED"));

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <div className="asmt-page">
            {/* Hero */}
            <div className="asmt-hero">
              <div className="asmt-hero-text">
                <h1 className="asmt-hero-title">{t("assessment_page.arena_title")}</h1>
                <p className="asmt-hero-subtitle">
                  {t("assessment_page.arena_subtitle")}
                </p>
              </div>
              <div className="asmt-hero-actions">
                <Link to="/assessments/create" className="btn btn-primary btn-lg">
                  {t("assessment_page.create")}
                </Link>
                <Link to="/assessments/join" className="btn btn-outline-secondary btn-lg">
                  {t("assessment_page.join_guest")}
                </Link>
              </div>
            </div>

            {/* Verification banner */}
            {!loading && verification && (
              <div className="asmt-banner">
                {verification.verifiedCreator ? (
                  <>
                    <span className="asmt-banner-icon">✅</span>
                    <span>
                      <strong>{t("assessments:verified_creator")}</strong> —{" "}
                      {t("assessments:verified_creator_line", {
                        remaining: verification.remaining,
                        limit: verification.limit,
                      })}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="asmt-banner-icon">📝</span>
                    <span>
                      <strong>{t("assessments:verification_required")}</strong> —{" "}
                      {t("assessments:verification_required_desc")}
                    </span>
                  </>
                )}
              </div>
            )}

            {/* Stats */}
            {!loading && (
              <div className="asmt-stats-row">
                <div className="asmt-stat-card card-accent-primary">
                  <strong>{activeCount}</strong>
                  <span>{t("assessment_page.active")}</span>
                </div>
                <div className="asmt-stat-card card-accent-info">
                  <strong>{participantCount}</strong>
                  <span>{t("assessment_page.participants")}</span>
                </div>
                <div className="asmt-stat-card card-accent-warning">
                  <strong>{problemCount}</strong>
                  <span>{t("assessment_page.problems")}</span>
                </div>
                <div className="asmt-stat-card card-accent-success">
                  <strong>{upcomingCount}</strong>
                  <span>{t("assessment_page.upcoming")}</span>
                </div>
              </div>
            )}

            {loading && (
              <div style={{ textAlign: "center", padding: "60px 0" }}>
                <div className="skeleton" style={{ height: 20, width: 200, margin: "0 auto 12px" }} />
                <div className="skeleton" style={{ height: 16, width: 300, margin: "0 auto" }} />
              </div>
            )}

            {/* My Assessments */}
            <section className="asmt-section">
              <div className="asmt-section-head">
                <h2>{t("assessment_page.my_assessments")}</h2>
                {!loading && <span className="asmt-section-count">{mine.length}</span>}
              </div>
              {!loading && mine.length === 0 && (
                <div className="asmt-empty">
                  <div className="asmt-empty-icon">📋</div>
                  <h3 className="asmt-empty-title">{t("assessment_page.no_assessments_yet")}</h3>
                  <p className="asmt-empty-text">
                    {t("assessment_page.no_assessments_desc")}
                  </p>
                  <Link to="/assessments/create" className="btn btn-primary">
                    {t("assessment_page.create")}
                  </Link>
                </div>
              )}
              {mine.length > 0 && (
                <div className="asmt-grid">
                  {mine.map(a => <AssessmentCard key={a.id} a={a} host onCreateSubmit={handleSubmit} />)}
                </div>
              )}
            </section>

            {/* Public Assessments */}
            <section className="asmt-section">
              <div className="asmt-section-head">
                <h2>{t("assessment_page.public_assessments")}</h2>
                {!loading && <span className="asmt-section-count">{pub.length}</span>}
              </div>
              {!loading && pub.length === 0 && (
                <div className="asmt-empty">
                  <div className="asmt-empty-icon">🌍</div>
                  <h3 className="asmt-empty-title">{t("assessment_page.no_public")}</h3>
                  <p className="asmt-empty-text">
                    {t("assessment_page.no_public_desc")}
                  </p>
                  <Link to="/assessments/create" className="btn btn-primary">
                    {t("assessment_page.create")}
                  </Link>
                </div>
              )}
              {pub.length > 0 && (
                <div className="asmt-grid">
                  {pub.map(a => <AssessmentCard key={a.id} a={a} host={a.isHost} />)}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}