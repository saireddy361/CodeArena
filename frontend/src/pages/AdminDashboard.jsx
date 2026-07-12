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
      <div>
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">Overview of platform activity.</p>

        <div className="stat-grid">
          <StatCard title="Users" value={stats.users} color="#5b6cfa" />
          <StatCard title="Problems" value={stats.problems} color="#2fbf71" />
          <StatCard title="Submissions" value={stats.submissions} color="#e8a838" />
          <StatCard title="Accepted" value={stats.accepted} color="#3db8e8" />
          <StatCard title="Rejected" value={stats.rejected} color="#e85d5d" />
          <StatCard title="Pending" value={stats.pending} color="#8a93a6" />
        </div>

        <hr className="my-5" />

        <div className="d-flex gap-3" style={{ flexWrap: "wrap" }}>
          <button
            className="btn btn-primary"
            onClick={() => navigate("/admin/problems")}
          >
            Manage Problems
          </button>
          <button
            className="btn btn-success"
            onClick={() => navigate("/admin/users")}
          >
            Manage Users
          </button>
          <button
            className="btn btn-warning"
            onClick={() => navigate("/admin/submissions")}
          >
            Manage Submissions
          </button>
        </div>
      </div>
    </Layout>
  );
}
