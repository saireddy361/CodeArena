export default function SectionCard({ title, children }) {
  return (
    <div className="card shadow-sm border-0 rounded-4 mb-4">
      <div className="card-header bg-white border-0 py-3">
        <h5 className="fw-bold mb-0">{title}</h5>
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}
