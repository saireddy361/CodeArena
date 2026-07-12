import "./DashboardCard.css";

export default function StatCard({
  title,
  value,
  color = "#5b6cfa",
  onClick,
}) {
  return (
    <div
      className="neu-stat-card"
      onClick={onClick}
      style={{ "--card-accent": color, cursor: onClick ? "pointer" : "default" }}
    >
      <div className="accent-line" />
      <h6>{title}</h6>
      <h2>{value}</h2>
    </div>
  );
}
