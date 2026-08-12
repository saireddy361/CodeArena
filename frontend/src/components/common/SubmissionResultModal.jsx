import { useTranslation } from "react-i18next";

export default function SubmissionResultModal({
  show,
  result,
  onClose,
  onViewSubmission,
}) {
  const { t } = useTranslation();

  if (!show || !result) return null;

  const status = result.status || "UNKNOWN";
  const accepted = status === "ACCEPTED";

  const titleMap = {
    ACCEPTED: t("comp.result_title_accepted"),
    WRONG_ANSWER: t("comp.result_title_wrong_answer"),
    COMPILATION_ERROR: t("comp.result_title_compilation_error"),
    RUNTIME_ERROR: t("comp.result_title_runtime_error"),
    TIME_LIMIT_EXCEEDED: t("comp.result_title_time_limit_exceeded"),
    MEMORY_LIMIT_EXCEEDED: t("comp.result_title_memory_limit_exceeded"),
    PENDING: t("comp.result_title_pending"),
    RUNNING: t("comp.result_title_running"),
  };

  const tests = result.testResults || [];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel" style={{ maxWidth: 640 }}>
        <div
          className="d-flex justify-content-between align-items-center gap-3"
          style={{ padding: "var(--space-5) var(--space-6)", borderBottom: "1px solid var(--border-subtle)" }}
        >
          <h4 className="mb-0">
            <span className={`badge ${accepted ? "badge-success" : "badge-error"} me-2`}>
              {status}
            </span>
            {titleMap[status] || status}
          </h4>
          <button type="button" className="pm-close" aria-label={t("comp.result_close", "Close")} onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body" style={{ padding: "var(--space-5) var(--space-6)" }}>
          <h5>{t("comp.result_passed_test_cases")}</h5>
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
              <strong>{t("comp.result_runtime")}</strong>
              <br />
              {result.runtime != null ? `${result.runtime} s` : "—"}
            </div>
            <div className="col-6">
              <strong>{t("comp.result_memory")}</strong>
              <br />
              {result.memory != null ? `${result.memory} MB` : "—"}
            </div>
          </div>

          {(result.firstSolve || result.xpAwarded > 0) && (
            <>
              <hr />
              <div className="badge badge-warning p-3 w-100 text-start" style={{ fontSize: "var(--text-sm)", borderRadius: "var(--radius-md)" }}>
                <strong>
                  {result.firstSolve
                    ? t("comp.result_xp_first_solve", { xp: result.xpAwarded ?? 0 })
                    : t("comp.result_xp", { xp: result.xpAwarded ?? 0 })}
                </strong>
                {result.totalScore != null && (
                  <span className="ms-2">
                    {t("comp.result_total", {
                      total: result.totalScore,
                      level: result.level ?? 1,
                    })}
                  </span>
                )}
                {result.newBadges?.length > 0 && (
                  <div className="mt-1">
                    {t("comp.result_badges", { badges: result.newBadges.join(", ") })}
                  </div>
                )}
              </div>
            </>
          )}

          {tests.length > 0 && (
            <>
              <hr />
              <h5 className="mb-3">{t("comp.result_per_test_results")}</h5>
              <div style={{ maxHeight: 240, overflowY: "auto" }}>
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t("comp.result_verdict")}</th>
                      <th>{t("comp.result_time")}</th>
                      <th>{t("comp.result_memory")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tests.map((t) => (
                      <tr key={t.caseIndex}>
                        <td>{t.caseIndex}</td>
                        <td>
                          <span
                            className={`badge ${
                              t.passed ? "badge-success" : "badge-error"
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
        <div className="d-flex justify-content-end gap-2" style={{ padding: "var(--space-4) var(--space-6)", borderTop: "1px solid var(--border-subtle)" }}>
          <button className="btn btn-secondary" onClick={onClose}>
            {t("comp.result_continue")}
          </button>
          <button className="btn btn-primary" onClick={onViewSubmission}>
            {t("comp.result_view_submission")}
          </button>
        </div>
      </div>
    </div>
  );
}
