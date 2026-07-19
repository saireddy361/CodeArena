export default function SubmissionResultModal({
  show,
  result,
  onClose,
  onViewSubmission,
}) {
  if (!show || !result) return null;

  const status = result.status || "UNKNOWN";
  const accepted = status === "ACCEPTED";

  const titleMap = {
    ACCEPTED: "🎉 Accepted",
    WRONG_ANSWER: "❌ Wrong Answer",
    COMPILATION_ERROR: "🛠️ Compilation Error",
    RUNTIME_ERROR: "💥 Runtime Error",
    TIME_LIMIT_EXCEEDED: "⏱️ Time Limit Exceeded",
    MEMORY_LIMIT_EXCEEDED: "📦 Memory Limit Exceeded",
    PENDING: "⏳ Pending",
    RUNNING: "🔄 Running",
  };

  const headerClass = accepted ? "bg-success" : "bg-danger";
  const tests = result.testResults || [];

  return (
    <div
      className="modal fade show"
      style={{
        display: "block",
        background: "rgba(0,0,0,.55)",
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content">
          <div className={`modal-header ${headerClass}`}>
            <h4 className="modal-title">{titleMap[status] || status}</h4>
          </div>
          <div className="modal-body">
            <h5>Passed Test Cases</h5>
            <h2>
              {result.passed ?? 0} / {result.total ?? 0}
            </h2>
            {result.message && (
              <p className="text-muted mt-2" style={{ whiteSpace: "pre-wrap" }}>
                {result.message}
              </p>
            )}
            <hr />
            <div className="row">
              <div className="col-6">
                <strong>Runtime</strong>
                <br />
                {result.runtime != null ? `${result.runtime} s` : "—"}
              </div>
              <div className="col-6">
                <strong>Memory</strong>
                <br />
                {result.memory != null ? `${result.memory} MB` : "—"}
              </div>
            </div>

            {(result.firstSolve || result.xpAwarded > 0) && (
              <>
                <hr />
                <div className="alert alert-warning mb-0">
                  <strong>
                    {result.firstSolve
                      ? `+${result.xpAwarded ?? 0} XP (first solve!)`
                      : `+${result.xpAwarded ?? 0} XP`}
                  </strong>
                  {result.totalScore != null && (
                    <span className="ms-2">
                      Total: {result.totalScore} XP · Level {result.level ?? 1}
                    </span>
                  )}
                  {result.newBadges?.length > 0 && (
                    <div className="mt-1">
                      Badges: {result.newBadges.join(", ")}
                    </div>
                  )}
                </div>
              </>
            )}

            {tests.length > 0 && (
              <>
                <hr />
                <h5 className="mb-3">Per-test results</h5>
                <div style={{ maxHeight: 240, overflowY: "auto" }}>
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Verdict</th>
                        <th>Time</th>
                        <th>Memory</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tests.map((t) => (
                        <tr key={t.caseIndex}>
                          <td>{t.caseIndex}</td>
                          <td>
                            <span
                              className={`badge ${
                                t.passed ? "bg-success" : "bg-danger"
                              }`}
                            >
                              {t.verdict || (t.passed ? "PASSED" : "FAILED")}
                            </span>
                          </td>
                          <td>{t.runtime != null ? `${t.runtime}s` : "—"}</td>
                          <td>{t.memory != null ? t.memory : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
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
