export default function SubmissionResultModal({
  show,
  result,
  onClose,
  onViewSubmission,
}) {
  if (!show || !result) return null;

  const accepted = result.status === "ACCEPTED";

  return (
    <div
      className="modal fade show"
      style={{
        display: "block",
        background: "rgba(0,0,0,.55)",
      }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div
            className={`modal-header ${accepted ? "bg-success" : "bg-danger"} text-white`}
          >
            <h4 className="modal-title">
              {accepted ? "🎉 Accepted" : "❌ Wrong Answer"}
            </h4>
          </div>
          <div className="modal-body">
            <h5>Passed Test Cases</h5>
            <h2>
              {result.passed} / {result.total}
            </h2>
            <hr />
            <div className="row">
              <div className="col-6">
                <strong>Runtime</strong>
                <br />
                {result.runtime} ms
              </div>
              <div className="col-6">
                <strong>Memory</strong>
                <br />
                {result.memory} MB
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>
              Continue
            </button>
            <button className="btn btn-primary" onClick={onViewSubmission}>
              View Submission
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
