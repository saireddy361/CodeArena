import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";

export default function TestCaseCard({ title, input, expected, output, passed }) {
  return (
    <div
      className="card mb-3"
      style={{
        background: "#252526",
        color: "#fff",
        border: "1px solid #3a3a3a",
        borderRadius: "12px",
      }}
    >
      <div
        className="card-header d-flex justify-content-between align-items-center"
        style={{ background: "#2d2d30" }}
      >
        <strong>{title}</strong>
        {passed ? (
          <span className="text-success">
            <FaCheckCircle /> Passed
          </span>
        ) : (
          <span className="text-danger">
            <FaTimesCircle /> Failed
          </span>
        )}
      </div>
      <div className="card-body">
        <small className="text-secondary">Input</small>
        <pre>{input}</pre>
        <small className="text-secondary">Expected</small>
        <pre>{expected}</pre>
        {output !== undefined && (
          <>
            <small className="text-secondary">Your Output</small>
            <pre>{output}</pre>
          </>
        )}
      </div>
    </div>
  );
}
