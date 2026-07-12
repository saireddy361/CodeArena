import "./DashboardCard.css";

export default function DashboardCard({ title, value, icon, color }) {
  return (
    <div
      className="dashboard-card"
      style={{ "--card-accent": color || "var(--primary)" }}
    >
      <div className="dashboard-icon">{icon}</div>
      <div className="dashboard-content">
        <h6>{title}</h6>
        <h2>{value}</h2>
      </div>
    </div>
  );
}
