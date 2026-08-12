import { useTranslation } from "react-i18next";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";

export default function RecentSubmissionCard({ problem, status, runtime }) {
  const { t } = useTranslation();
  const accepted = status === "ACCEPTED";

  return (
    <div className="d-flex justify-content-between align-items-center border-bottom py-3">
      <div>
        <h6 className="mb-1">{problem}</h6>
        <small className="text-muted">{runtime} {t("comp.time_unit")}</small>
      </div>
      <span className={`badge ${accepted ? "badge-success" : "badge-error"}`}>
        {accepted ? <FaCheckCircle className="me-1" /> : <FaTimesCircle className="me-1" />}
        {status}
      </span>
    </div>
  );
}
