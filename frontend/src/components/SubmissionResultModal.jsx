import { useTranslation } from "react-i18next";

export default function SubmissionResultModal({
  show,
  result,
  onClose,
  onViewSubmission,
}) {
  const { t } = useTranslation();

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
              {accepted ? t("comp.result_title_accepted") : t("comp.result_title_wrong_answer")}
            </h4>
          </div>
          <div className="modal-body">
            <h5>{t("comp.result_passed_test_cases")}</h5>
            <h2>
              {result.passed} / {result.total}
            </h2>
            <hr />
            <div className="row">
              <div className="col-6">
                <strong>{t("comp.result_runtime")}</strong>
                <br />
                {result.runtime} ms
              </div>
              <div className="col-6">
                <strong>{t("comp.result_memory")}</strong>
                <br />
                {result.memory} MB
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onClose}>
              {t("comp.result_continue")}
            </button>
            <button className="btn btn-primary" onClick={onViewSubmission}>
              {t("comp.result_view_submission")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
