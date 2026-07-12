import "../DashboardCard.css";

export default function DashboardCard({ title, value, icon, color }) {
  return (
    <div
      className="dashboard-card"
      style={{
        borderLeft: `6px solid ${color}`,
      }}
    >
      <div className="dashboard-icon">{icon}</div>
      <div className="dashboard-content">
        <h6>{title}</h6>
        <h2>{value}</h2>
      </div>
    </div>
  );
}
