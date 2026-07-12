export default function LoadingOverlay({ show, text }) {
  if (!show) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.45)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 2000,
      }}
    >
      <div className="card p-4 shadow">
        <div className="spinner-border text-primary mb-3" />
        <h5>{text}</h5>
      </div>
    </div>
  );
}
