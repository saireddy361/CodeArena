import { useEffect, useState } from "react";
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

function AssessmentCard({ a, host }) {
  const statusColors = {
    DRAFT: "badge-muted",
    SCHEDULED: "badge-warning",
    RUNNING: "badge-success",
    COMPLETED: "badge-info",
    CANCELLED: "badge-error",
  };

  const statusIcons = {
    DRAFT: "📝",
    SCHEDULED: "📅",
    RUNNING: "▶",
    COMPLETED: "✅",
    CANCELLED: "❌",
  };

  return (
    <article className="asmt-card">
      <div className="asmt-card-top">
        <span className={`asmt-badge ${statusColors[a.status] || "badge-muted"}`}>
          {statusIcons[a.status] || "📋"} {a.status}
        </span>
        <span className="asmt-badge asmt-badge-access">{a.accessType === "INVITATION" ? "🔒" : "🌍"} {a.accessType}</span>
        <span className="asmt-badge asmt-badge-type">{a.assessmentType}</span>
      </div>

      <h3 className="asmt-card-title">{a.name}</h3>
      <p className="asmt-card-org">{a.organizationName || "Organization"}</p>

      <div className="asmt-card-meta-grid">
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">🕒</span>
          <span>{a.durationMinutes || "—"} min</span>
        </div>
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">👥</span>
          <span>{a.participantCount ?? 0} joined</span>
        </div>
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">📚</span>
          <span>{a.problemCount ?? 0} problems</span>
        </div>
        <div className="asmt-card-meta-item">
          <span className="asmt-card-meta-icon">🏆</span>
          <span>{a.avgScore ?? "—"} avg</span>
        </div>
      </div>

      <div className="asmt-card-date">
        {formatDate(a.windowStart)} → {formatDate(a.windowEnd)}
      </div>

      <div className="asmt-card-actions">
        {host && (
          <>
            <Link to={`/assessments/${a.id}/host`} className="btn btn-primary btn-sm">
              Dashboard
            </Link>
            <Link to={`/assessments/${a.id}/problems`} className="btn btn-outline-secondary btn-sm">
              Manage
            </Link>
            <Link to={`/assessments/${a.id}/results`} className="btn btn-outline-secondary btn-sm">
              Results
            </Link>
          </>
        )}
        {!host && (
          <Link to={`/assessments/join/${a.publicCode}`} className="btn btn-outline-secondary btn-sm">
            View Details
          </Link>
        )}
      </div>
    </article>
  );
}

export default function Assessments() {
  const [mine, setMine] = useState([]);
  const [pub, setPub] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      assessments.mine().catch(() => ({ data: { data: [] } })),
      assessments.publicList().catch(() => ({ data: { data: [] } })),
    ])
      .then(([m, p]) => {
        setMine(m.data?.data || []);
        setPub(p.data?.data || []);
      })
      .catch(() => notify.error("Could not load assessments"))
      .finally(() => setLoading(false));
  }, []);

  const activeCount = mine.filter(a => a.status === "RUNNING" || a.status === "SCHEDULED").length + pub.filter(a => a.status === "RUNNING" || a.status === "SCHEDULED").length;
  const participantCount = [...mine, ...pub].reduce((sum, a) => sum + (a.participantCount || 0), 0);
  const problemCount = [...mine, ...pub].reduce((sum, a) => sum + (a.problemCount || 0), 0);
  const upcomingCount = [...mine, ...pub].filter(a => a.status === "SCHEDULED").length;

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
                <h1 className="asmt-hero-title">Assessment Arena</h1>
                <p className="asmt-hero-subtitle">
                  Create coding assessments for hiring, campus drives and certifications.
                </p>
              </div>
              <div className="asmt-hero-actions">
                <Link to="/assessments/create" className="btn btn-primary btn-lg">
                  + Create Assessment
                </Link>
                <Link to="/assessments/join" className="btn btn-outline-secondary btn-lg">
                  Join as Guest
                </Link>
              </div>
            </div>

            {/* Stats */}
            {!loading && (
              <div className="asmt-stats-row">
                <div className="asmt-stat-card">
                  <strong>{activeCount}</strong>
                  <span>Active</span>
                </div>
                <div className="asmt-stat-card">
                  <strong>{participantCount}</strong>
                  <span>Participants</span>
                </div>
                <div className="asmt-stat-card">
                  <strong>{problemCount}</strong>
                  <span>Problems</span>
                </div>
                <div className="asmt-stat-card">
                  <strong>{upcomingCount}</strong>
                  <span>Upcoming</span>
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
                <h2>My Assessments</h2>
                {!loading && <span className="asmt-section-count">{mine.length}</span>}
              </div>
              {!loading && mine.length === 0 && (
                <div className="asmt-empty">
                  <div className="asmt-empty-icon">📋</div>
                  <h3 className="asmt-empty-title">No Assessments Yet</h3>
                  <p className="asmt-empty-text">
                    Create your first assessment for campus drives, hiring tests, or internal exams.
                  </p>
                  <Link to="/assessments/create" className="btn btn-primary">
                    + Create Assessment
                  </Link>
                </div>
              )}
              {mine.length > 0 && (
                <div className="asmt-grid">
                  {mine.map(a => <AssessmentCard key={a.id} a={a} host />)}
                </div>
              )}
            </section>

            {/* Public Assessments */}
            <section className="asmt-section">
              <div className="asmt-section-head">
                <h2>Public Assessments</h2>
                {!loading && <span className="asmt-section-count">{pub.length}</span>}
              </div>
              {!loading && pub.length === 0 && (
                <div className="asmt-empty">
                  <div className="asmt-empty-icon">🌍</div>
                  <h3 className="asmt-empty-title">No Public Assessments</h3>
                  <p className="asmt-empty-text">
                    No public assessments available right now. Create one or join using an invitation code.
                  </p>
                  <Link to="/assessments/create" className="btn btn-primary">
                    + Create Assessment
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