import "./DashboardCard.css";

const ACCENT_MAP = {
  primary: "card-accent-primary",
  success: "card-accent-success",
  warning: "card-accent-warning",
  info: "card-accent-info",
  error: "card-accent-error",
};

export default function StatCard({
  title,
  value,
  color = "primary",
  onClick,
}) {
  const accentClass = ACCENT_MAP[color] || ACCENT_MAP.primary;
  return (
    <div
      className={`neu-stat-card ${accentClass}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      <div className="accent-line" />
      <h6>{title}</h6>
      <h2>{value}</h2>
    </div>
  );
}
