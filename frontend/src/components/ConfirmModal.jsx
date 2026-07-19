/**
 * Soft Modern confirmation dialog (theme-aware).
 */
export default function ConfirmModal({
  show,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  /** "danger" | "primary" | "warning" */
  confirmVariant = "danger",
  /** kept for API compatibility — maps to confirmVariant if needed */
  headerVariant,
}) {
  if (!show) return null;

  const variant = confirmVariant || headerVariant || "danger";

  const icon =
    variant === "primary" ? "↻" : variant === "warning" ? "!" : "✕";

  const confirmBtnClass =
    variant === "primary"
      ? "confirm-modal-btn confirm-modal-btn-primary"
      : variant === "warning"
      ? "confirm-modal-btn confirm-modal-btn-warning"
      : "confirm-modal-btn confirm-modal-btn-danger";

  return (
    <div className="confirm-modal-overlay" role="presentation" onClick={onCancel}>
      <div
        className={`confirm-modal confirm-modal-${variant}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="confirm-modal-close"
          aria-label="Close"
          onClick={onCancel}
        >
          ×
        </button>

        <div className={`confirm-modal-icon confirm-modal-icon-${variant}`}>
          <span aria-hidden>{icon}</span>
        </div>

        <h2 id="confirm-modal-title" className="confirm-modal-title">
          {title}
        </h2>

        {message && <p className="confirm-modal-message">{message}</p>}

        <div className="confirm-modal-actions">
          <button
            type="button"
            className="confirm-modal-btn confirm-modal-btn-ghost"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button type="button" className={confirmBtnClass} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
