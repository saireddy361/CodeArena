import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";

export default function AdminDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    users: 0,
    problems: 0,
    submissions: 0,
    accepted: 0,
    rejected: 0,
    pending: 0,
  });
  const [queue, setQueue] = useState([]);
  const [reviewingId, setReviewingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadDashboard();
    loadQueue();

    const interval = window.setInterval(() => {
      loadDashboard();
      loadQueue();
    }, 8000);

    return () => window.clearInterval(interval);
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.get("/admin/dashboard");
      setStats(res.data.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadQueue = async () => {
    try {
      const res = await api.get("/admin/assessments/review-queue");
      setQueue(res.data.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  const review = async (id, action) => {
    setBusy(true);
    try {
      await api.put(`/admin/assessments/${id}/review`, {
        action,
        reason: action === "REJECT" ? reason.trim() : null,
      });
      setQueue((prev) => prev.filter((a) => a.id !== id));
      setRejectingId(null);
      setReason("");
      loadDashboard();
    } catch (err) {
      console.log(err);
    } finally {
      setBusy(false);
      setReviewingId(null);
    }
  };

  return (
    <Layout>
      <div className="user-dashboard">
        <header className="page-header">
          <h1 className="page-title">{t("admin.dashboard")}</h1>
          <p className="page-subtitle">{t("admin_page.subtitle")}</p>
        </header>

        <section className="stat-section" aria-label={t("admin.review_queue.platform_statistics", { ns: "admin" })}>
          <div className="stat-grid">
            <StatCard title={t("admin_page.users")} value={stats.users} color="primary" />
            <StatCard title={t("admin_page.problems")} value={stats.problems} color="success" />
            <StatCard title={t("admin_page.submissions")} value={stats.submissions} color="warning" />
            <StatCard title={t("admin_page.accepted")} value={stats.accepted} color="info" />
            <StatCard title={t("admin_page.rejected")} value={stats.rejected} color="error" />
            <StatCard title={t("admin_page.pending")} value={stats.pending} color="primary" />
          </div>
        </section>

        <section className="section-card mt-6" aria-labelledby="admin-actions-heading">
          <header className="section-head">
            <h3 id="admin-actions-heading" className="section-title">
              {t("admin_page.quick_actions")}
            </h3>
          </header>
          <div className="section-body quick-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("/admin/problems")}
            >
              {t("admin_page.manage_problems")}
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => navigate("/admin/users")}
            >
              {t("admin_page.manage_users")}
            </button>
            <button
              type="button"
              className="btn btn-warning"
              onClick={() => navigate("/admin/submissions")}
            >
              {t("admin_page.manage_submissions")}
            </button>
            <button
              type="button"
              className="btn btn-info"
              onClick={() => navigate("/admin/certifications")}
            >
              {t("admin_page.manage_certifications")}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate("/assessments")}
            >
              {t("admin_page.assessment_arena")}
            </button>
          </div>
        </section>

        <section className="section-card mt-6" aria-labelledby="review-heading">
          <header className="section-head">
            <h3 id="review-heading" className="section-title">
              {t("admin.review_queue.reviews_title", { ns: "admin" })}
            </h3>
            {queue.length > 0 && <span className="badge badge-warning">{t("admin.review_queue.pending_count", { count: queue.length, ns: "admin" })}</span>}
          </header>
          <div className="section-body">
            {queue.length === 0 ? (
              <p className="text-muted">{t("admin.review_queue.no_reviews", { ns: "admin" })}</p>
            ) : (
              <div className="table-wrap">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">{t("admin.review_queue.col_assessment", { ns: "admin" })}</th>
                      <th scope="col">{t("admin.review_queue.col_organization", { ns: "admin" })}</th>
                      <th scope="col">{t("admin.review_queue.col_window", { ns: "admin" })}</th>
                      <th scope="col">{t("admin.review_queue.col_problems", { ns: "admin" })}</th>
                      <th scope="col">{t("admin.review_queue.col_action", { ns: "admin" })}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queue.map((a) => (
                      <tr key={a.id}>
                        <td className="fw-bold">{a.name}</td>
                        <td>{a.organizationName || "—"}</td>
                        <td>
                          {a.windowStart
                            ? new Date(a.windowStart).toLocaleDateString()
                            : "—"}
                          {" → "}
                          {a.windowEnd ? new Date(a.windowEnd).toLocaleDateString() : "—"}
                        </td>
                        <td>{a.problemCount ?? 0}</td>
                        <td>
                          {rejectingId === a.id ? (
                            <div className="d-flex gap-2 align-items-center flex-wrap">
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                style={{ maxWidth: 220 }}
                                placeholder={t("admin.review_queue.reason_placeholder", { ns: "admin" })}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                              />
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={busy}
                                onClick={() => review(a.id, "REJECT")}
                              >
                                {t("admin.review_queue.reject", { ns: "admin" })}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm"
                                disabled={busy}
                                onClick={() => {
                                  setRejectingId(null);
                                  setReason("");
                                }}
                              >
                                {t("common.cancel")}
                              </button>
                            </div>
                          ) : (
                            <div className="d-flex gap-2">
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                disabled={busy}
                                onClick={() => {
                                  setReviewingId(a.id);
                                  review(a.id, "APPROVE");
                                }}
                              >
                                {t("admin.review_queue.approve", { ns: "admin" })}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                disabled={busy}
                                onClick={() => setRejectingId(a.id)}
                              >
                                {t("admin.review_queue.reject", { ns: "admin" })}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
