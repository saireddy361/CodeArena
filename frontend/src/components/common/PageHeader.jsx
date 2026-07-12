export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h2 className="fw-bold mb-1">{title}</h2>
        <p className="text-secondary mb-0">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
