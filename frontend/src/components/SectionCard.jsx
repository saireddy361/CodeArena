export default function SectionCard({ title, children }) {
  return (
    <div className="section-card mb-4">
      {title && (
        <div className="section-head">
          <h5 className="fw-bold mb-0">{title}</h5>
        </div>
      )}
      <div className="section-body">{children}</div>
    </div>
  );
}
