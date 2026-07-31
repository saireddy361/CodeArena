import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    users: 0,
    problems: 0,
    submissions: 0,
    accepted: 0,
    rejected: 0,
    pending: 0,
  });

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.get("/admin/dashboard");
      setStats(res.data.data);
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <Layout>
      <div className="user-dashboard">
        <header className="page-header">
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">Overview of platform activity.</p>
        </header>

        <section className="stat-section" aria-label="Platform statistics">
          <div className="stat-grid">
            <StatCard title="Users" value={stats.users} color="primary" />
            <StatCard title="Problems" value={stats.problems} color="success" />
            <StatCard title="Submissions" value={stats.submissions} color="warning" />
            <StatCard title="Accepted" value={stats.accepted} color="info" />
            <StatCard title="Rejected" value={stats.rejected} color="error" />
            <StatCard title="Pending" value={stats.pending} color="primary" />
          </div>
        </section>

        <section className="section-card mt-6" aria-labelledby="admin-actions-heading">
          <header className="section-head">
            <h3 id="admin-actions-heading" className="section-title">
              Quick actions
            </h3>
          </header>
          <div className="section-body quick-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("/admin/problems")}
            >
              Manage Problems
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => navigate("/admin/users")}
            >
              Manage Users
            </button>
            <button
              type="button"
              className="btn btn-warning"
              onClick={() => navigate("/admin/submissions")}
            >
              Manage Submissions
            </button>
            <button
              type="button"
              className="btn btn-info"
              onClick={() => navigate("/admin/certifications")}
            >
              Manage Certifications
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate("/assessments")}
            >
              Assessment Arena
            </button>
          </div>
        </section>
      </div>
    </Layout>
  );
}
