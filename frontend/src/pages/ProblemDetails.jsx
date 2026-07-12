import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import Editor from "@monaco-editor/react";
import { notify } from "../utils/notify";
import SubmissionResultModal from "../components/common/SubmissionResultModal";
import TestCaseCard from "../components/problem/TestCaseCard";
import ThemeToggle from "../components/ThemeToggle";
import "../styles/problem.css";

export default function ProblemDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [problem, setProblem] = useState(null);
  const templates = {
    Java: `public class Main {
    public static void main(String[] args) {
    }}`,
    Python: `def main():
    pass

if __name__ == "__main__":
    main()`,
    "C++": `#include <iostream>
using namespace std;
int main() {
    return 0;
}`,
    C: `#include <stdio.h>
int main() {
    return 0;
}`,
    JavaScript: `function main() {}
main();`,
  };
  const monacoLanguage = {
    Java: "java",
    Python: "python",
    "C++": "cpp",
    C: "c",
    JavaScript: "javascript",
  };
  const [language, setLanguage] = useState("Java");
  const [codes, setCodes] = useState({
    Java: templates.Java,
    Python: templates.Python,
    "C++": templates["C++"],
    C: templates.C,
    JavaScript: templates.JavaScript,
  });
  const [code, setCode] = useState(templates.Java);
  const [customInput, setCustomInput] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [bottomTab, setBottomTab] = useState("tests");
  const [output, setOutput] = useState("");
  const [testResults, setTestResults] = useState([]);
  const [running, setRunning] = useState(false);
  const [activeTab, setActiveTab] = useState("description");
  const [showResult, setShowResult] = useState(false);
  const [judgeResult, setJudgeResult] = useState(null);

  const runCode = async () => {
    try {
      setRunning(true);
      setOutput("Running...");
      setTestResults([]);

      if (customInput.trim() !== "") {
        const response = await api.post("/code/run", {
          language,
          sourceCode: code,
          stdin: customInput,
        });
        const result = response.data;
        if (result.error) {
          setOutput(result.error);
        } else {
          setOutput(result.output);
        }
        setTestResults([]);
        setBottomTab("output");
      } else {
        console.log("Calling /code/run-samples...");
        const response = await api.post("/code/run-samples", {
          problemId: problem.id,
          language,
          sourceCode: code,
        });
        console.log("Full response:", response);
        console.log("Response data:", response.data);
        console.log("Results:", response.data.results);
        setTestResults(response.data.results || []);
        console.log("setTestResults called");
        setOutput("");
        setBottomTab("tests");
      }
    } catch (err) {
      console.log(err);
      setOutput("Unable to execute code.");
      setTestResults([]);
    } finally {
      setRunning(false);
    }
  };

  const resetCode = () => {
    setCode(templates[language]);
    setCodes({
      ...codes,
      [language]: templates[language],
    });
  };

  useEffect(() => {
    loadProblem();
  }, []);

  const loadProblem = async () => {
    try {
      const res = await api.get(`/problems/${id}`);
      setProblem(res.data.data);
    } catch (err) {
      console.log(err);
    }
  };

  const submitSolution = async () => {
    try {
      const response = await api.post("/submissions", {
        problemId: problem.id,
        language,
        sourceCode: code,
      });
      setJudgeResult(response.data.data);
      setShowResult(true);
    } catch (err) {
      console.log(err);
      notify.error("Submission Failed");
    }
  };

  console.log("Current testResults:", testResults);

  if (!problem)
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh", background: "var(--neu-bg)" }}
      >
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );

  const diffClass =
    problem.difficulty === "EASY"
      ? "badge bg-success"
      : problem.difficulty === "MEDIUM"
      ? "badge bg-warning text-dark"
      : "badge bg-danger";

  return (
    <div className="problem-workspace">
      <div className="problem-topbar">
        <div className="d-flex align-items-center gap-3">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate("/problems")}
          >
            ← Back
          </button>
          <h3>{problem.title}</h3>
          <span className={diffClass}>{problem.difficulty}</span>
        </div>
        <ThemeToggle />
      </div>

      <div className="problem-body">
        <div className="problem-left">
          <div className="problem-left-inner">
            <h5>Description</h5>
            <p>{problem.description}</p>
            <hr />
            <h5>Input Format</h5>
            <p>{problem.inputFormat}</p>
            <hr />
            <h5>Output Format</h5>
            <p>{problem.outputFormat}</p>
            <hr />
            <h5>Constraints</h5>
            <div className="problem-code-block">
              <pre className="mb-0">{problem.constraints}</pre>
            </div>
            <h5>Sample Input</h5>
            <div className="problem-code-block dark">
              <pre className="mb-0">{problem.sampleInput}</pre>
            </div>
            <h5>Sample Output</h5>
            <div className="problem-code-block dark">
              <pre className="mb-0">{problem.sampleOutput}</pre>
            </div>
          </div>
        </div>

        <div className="problem-right">
          <div className="problem-editor-bar">
            <select
              className="form-select"
              value={language}
              onChange={(e) => {
                const newLanguage = e.target.value;
                setLanguage(newLanguage);
                setCode(codes[newLanguage]);
              }}
            >
              <option>Java</option>
              <option>Python</option>
              <option>C++</option>
              <option>C</option>
              <option>JavaScript</option>
            </select>
            <button className="btn btn-sm" onClick={resetCode}>
              Reset Code
            </button>
          </div>

          <div style={{ flex: 1, minHeight: "280px" }}>
            <Editor
              height="100%"
              language={monacoLanguage[language]}
              theme="vs-dark"
              value={code}
              onChange={(value) => {
                setCode(value);
                setCodes({
                  ...codes,
                  [language]: value,
                });
              }}
              options={{
                minimap: { enabled: false },
                fontSize: 15,
                fontFamily: "JetBrains Mono",
                automaticLayout: true,
                scrollBeyondLastLine: false,
                wordWrap: "on",
                lineNumbers: "on",
                tabSize: 4,
                padding: { top: 15 },
                roundedSelection: true,
                cursorBlinking: "smooth",
                smoothScrolling: true,
              }}
            />
          </div>

          <div style={{ padding: "10px 14px", background: "#1e1e1e" }}>
            <button
              className="btn btn-outline-info btn-sm"
              onClick={() => setShowCustomInput(!showCustomInput)}
            >
              {showCustomInput ? "Hide Custom Input ▲" : "Custom Input ▼"}
            </button>
            {showCustomInput && (
              <textarea
                className="form-control mt-2"
                rows={4}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                style={{
                  background: "#2d2d30",
                  color: "#eee",
                  boxShadow: "none",
                  border: "1px solid #444",
                }}
              />
            )}
          </div>

          <div className="problem-bottom">
            <div className="problem-tabs">
              <button
                className={`btn ${bottomTab === "tests" ? "active-tab" : ""}`}
                onClick={() => setBottomTab("tests")}
              >
                Test Cases
              </button>
              <button
                className={`btn ${bottomTab === "console" ? "active-tab" : ""}`}
                onClick={() => setBottomTab("console")}
              >
                Console
              </button>
              <button
                className={`btn ${bottomTab === "output" ? "active-tab" : ""}`}
                onClick={() => setBottomTab("output")}
              >
                Output
              </button>
            </div>

            <div className="problem-panel">
              {bottomTab === "tests" && (
                <div>
                  <h6 style={{ color: "#ccc" }}>Visible Test Cases</h6>
                  <div className="mt-3">
                    {testResults.length > 0 ? (
                      testResults.map((test, index) => (
                        <TestCaseCard
                          key={index}
                          title={`Sample ${index + 1}`}
                          input={test.input}
                          expected={test.expectedOutput}
                          output={test.actualOutput}
                          passed={test.passed}
                        />
                      ))
                    ) : (
                      <div style={{ color: "#888" }}>
                        Run code to see sample test results.
                      </div>
                    )}
                  </div>
                </div>
              )}
              {bottomTab === "console" && (
                <pre style={{ color: "#7dffb3" }}>
                  Status: Ready{"\n"}Language: {language}
                  {"\n"}Press Run Code.
                </pre>
              )}
              {bottomTab === "output" && (
                <pre style={{ color: "#7dffb3" }}>{output || "No output yet."}</pre>
              )}
            </div>

            <div className="problem-actions">
              <button
                className="btn btn-primary"
                onClick={runCode}
                disabled={running}
              >
                ▶ Run Code
              </button>
              <button className="btn btn-success" onClick={submitSolution}>
                ✓ Submit
              </button>
            </div>
          </div>
        </div>
      </div>

      <SubmissionResultModal
        show={showResult}
        result={judgeResult}
        onClose={() => setShowResult(false)}
        onViewSubmission={() => navigate("/submissions")}
      />
    </div>
  );
}
