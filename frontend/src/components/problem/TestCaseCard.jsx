import { useTranslation } from "react-i18next";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";

/**
 * Theme-aware sample test result card (works in light + dark mode).
 */
export default function TestCaseCard({ title, input, expected, output, passed }) {
  const { t } = useTranslation();
  return (
    <div className={`testcase-card ${passed ? "is-pass" : "is-fail"}`}>
      <div className="testcase-card-header">
        <strong>{title}</strong>
        {passed ? (
          <span className="testcase-badge pass">
            <FaCheckCircle /> {t("problems.test_case_passed", { ns: "problems" })}
          </span>
        ) : (
          <span className="testcase-badge fail">
            <FaTimesCircle /> {t("problems.test_case_failed", { ns: "problems" })}
          </span>
        )}
      </div>
      <div className="testcase-card-body">
        <div className="testcase-block">
          <span className="testcase-label">{t("problems.test_case_input", { ns: "problems" })}</span>
          <pre className="testcase-pre">{input ?? "—"}</pre>
        </div>
        <div className="testcase-block">
          <span className="testcase-label">{t("problems.test_case_expected", { ns: "problems" })}</span>
          <pre className="testcase-pre">{expected ?? "—"}</pre>
        </div>
        {output !== undefined && (
          <div className="testcase-block">
            <span className="testcase-label">{t("problems.test_case_your_output", { ns: "problems" })}</span>
            <pre className={`testcase-pre ${passed ? "" : "is-wrong"}`}>
              {output === "" || output == null ? t("problems.test_case_empty_output", { ns: "problems" }) : output}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
