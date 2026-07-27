import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { assessments } from "../../api/assessmentApi";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

function formatWhen(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function AssessmentCard({ a, host }) {
  return (
    <article className="asmt-card">
      <div className="asmt-card-meta">
        <span className={`asmt-badge status-${a.status}`}>{a.status}</span>
        <span className="asmt-badge">{a.accessType}</span>
        <span className="asmt-badge">{a.assessmentType}</span>
      </div>
      <h3 title={a.name}>{a.name}</h3>
      <p className="asmt-card-org">{a.organizationName || "Organization"}</p>
      <div className="meta">
        <div>
          {formatWhen(a.windowStart)} → {formatWhen(a.windowEnd)}
        </div>
        <div>
          {a.durationMinutes} min personal · {a.participantCount ?? 0} joined ·{" "}
          {a.problemCount ?? 0} problems
        </div>
        <div>
          Code: <strong>{a.publicCode}</strong>
        </div>
      </div>
      <div className="asmt-card-actions">
        {host && (
          <Link
            to={`/assessments/${a.id}/host`}
            className="btn btn-primary btn-sm"
          >
            Host dashboard
          </Link>
        )}
        <Link
          to={`/assessments/join/${a.publicCode}`}
          className="btn btn-outline-secondary btn-sm"
        >
          Join link
        </Link>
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

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <div className="asmt-page">
            <div className="asmt-page-head">
              <div>
                <h1 className="page-title">Assessment Arena</h1>
                <p className="page-subtitle">
                  Organization coding assessments — invitations, guest join, host
                  monitoring, and anti-cheat.
                </p>
              </div>
              <div className="asmt-page-actions">
                <Link to="/assessments/create" className="btn btn-primary">
                  Create assessment
                </Link>
                <Link
                  to="/assessments/join"
                  className="btn btn-outline-secondary"
                >
                  Join as guest
                </Link>
              </div>
            </div>

            {loading && <p className="text-muted">Loading assessments…</p>}

            <section className="asmt-section">
              <div className="asmt-section-head">
                <h2>My assessments</h2>
                {!loading && (
                  <span className="asmt-section-count">{mine.length}</span>
                )}
              </div>
              {!loading && !mine.length && (
                <div className="section-card asmt-empty">
                  <div className="section-body">
                    <p className="text-muted mb-0">
                      You have not created any assessments yet. Create one for
                      campus drives, hiring tests, or internal exams.
                    </p>
                    <Link
                      to="/assessments/create"
                      className="btn btn-primary btn-sm"
                      style={{ marginTop: 12 }}
                    >
                      Create assessment
                    </Link>
                  </div>
                </div>
              )}
              {!!mine.length && (
                <div className="asmt-grid">
                  {mine.map((a) => (
                    <AssessmentCard key={a.id} a={a} host />
                  ))}
                </div>
              )}
            </section>

            <section className="asmt-section">
              <div className="asmt-section-head">
                <h2>Public assessments</h2>
                {!loading && (
                  <span className="asmt-section-count">{pub.length}</span>
                )}
              </div>
              {!loading && !pub.length && (
                <div className="section-card asmt-empty">
                  <div className="section-body">
                    <p className="text-muted mb-0">
                      No public assessments right now. Invitation-only sessions
                      stay private to invitees.
                    </p>
                  </div>
                </div>
              )}
              {!!pub.length && (
                <div className="asmt-grid">
                  {pub.map((a) => (
                    <AssessmentCard key={a.id} a={a} host={a.isHost} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
