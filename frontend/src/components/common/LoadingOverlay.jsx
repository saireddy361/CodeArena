export default function LoadingOverlay({ show, text }) {
  if (!show) return null;

  return (
    <div
      className="modal-backdrop"
      role="alertdialog"
      aria-busy="true"
      aria-label={text || "Loading"}
      style={{ zIndex: 2000 }}
    >
      <div className="card p-4">
        <div className="spinner spinner-primary mb-3" />
        <h5 className="text-center mb-0">{text}</h5>
      </div>
    </div>
  );
}
