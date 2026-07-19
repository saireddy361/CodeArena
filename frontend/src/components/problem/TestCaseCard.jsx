import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";

/**
 * Theme-aware sample test result card (works in light + dark mode).
 */
export default function TestCaseCard({ title, input, expected, output, passed }) {
  return (
    <div className={`testcase-card ${passed ? "is-pass" : "is-fail"}`}>
      <div className="testcase-card-header">
        <strong>{title}</strong>
        {passed ? (
          <span className="testcase-badge pass">
            <FaCheckCircle /> Passed
          </span>
        ) : (
          <span className="testcase-badge fail">
            <FaTimesCircle /> Failed
          </span>
        )}
      </div>
      <div className="testcase-card-body">
        <div className="testcase-block">
          <span className="testcase-label">Input</span>
          <pre className="testcase-pre">{input ?? "—"}</pre>
        </div>
        <div className="testcase-block">
          <span className="testcase-label">Expected</span>
          <pre className="testcase-pre">{expected ?? "—"}</pre>
        </div>
        {output !== undefined && (
          <div className="testcase-block">
            <span className="testcase-label">Your Output</span>
            <pre className={`testcase-pre ${passed ? "" : "is-wrong"}`}>
              {output === "" || output == null ? "(empty)" : output}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
