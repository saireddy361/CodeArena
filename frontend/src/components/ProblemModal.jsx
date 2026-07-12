import { useState, useEffect } from "react";

export default function ProblemModal({
  show,
  onClose,
  onSave,
  initialData,
}) {
  const [problem, setProblem] = useState({
    title: "",
    difficulty: "EASY",
    description: "",
    inputFormat: "",
    outputFormat: "",
    constraints: "",
    sampleInput: "",
    sampleOutput: "",
    topics: "",
    sampleTests: [{ input: "", output: "" }],
    hiddenTests: [{ input: "", output: "" }],
  });

  useEffect(() => {
    if (initialData) {
      setProblem({
        ...initialData,
        topics: initialData.topics || "",
        sampleTests: initialData.sampleTests || [{ input: "", output: "" }],
        hiddenTests: initialData.hiddenTests || [{ input: "", output: "" }],
      });
    } else {
      setProblem({
        title: "",
        difficulty: "EASY",
        description: "",
        inputFormat: "",
        outputFormat: "",
        constraints: "",
        sampleInput: "",
        sampleOutput: "",
        topics: "",
        sampleTests: [{ input: "", output: "" }],
        hiddenTests: [{ input: "", output: "" }],
      });
    }
  }, [initialData]);

  if (!show) return null;

  const handleChange = (e) => {
    setProblem({
      ...problem,
      [e.target.name]: e.target.value,
    });
  };

  const addSampleTest = () => {
    setProblem({
      ...problem,
      sampleTests: [
        ...problem.sampleTests,
        { input: "", output: "" },
      ],
    });
  };

  const removeSampleTest = (index) => {
    setProblem({
      ...problem,
      sampleTests: problem.sampleTests.filter((_, i) => i !== index),
    });
  };

  const updateSampleTest = (index, field, value) => {
    const tests = [...problem.sampleTests];
    tests[index][field] = value;
    setProblem({
      ...problem,
      sampleTests: tests,
    });
  };

  const addHiddenTest = () => {
    setProblem({
      ...problem,
      hiddenTests: [
        ...problem.hiddenTests,
        { input: "", output: "" },
      ],
    });
  };

  const removeHiddenTest = (index) => {
    setProblem({
      ...problem,
      hiddenTests: problem.hiddenTests.filter((_, i) => i !== index),
    });
  };

  const updateHiddenTest = (index, field, value) => {
    const tests = [...problem.hiddenTests];
    tests[index][field] = value;
    setProblem({
      ...problem,
      hiddenTests: tests,
    });
  };

  return (
    <>
      <div
        className="modal fade show"
        style={{ display: "block", background: "rgba(0,0,0,.5)" }}
      >
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header bg-primary text-white">
              <h5 className="modal-title">
                {initialData ? "Edit Problem" : "Add Problem"}
              </h5>
              <button
                className="btn-close btn-close-white"
                onClick={onClose}
              ></button>
            </div>
            <div className="modal-body">
              <div className="mb-3">
                <label>Title</label>
                <input
                  className="form-control"
                  name="title"
                  value={problem.title}
                  onChange={handleChange}
                />
              </div>
              <div className="mb-3">
                <label>Difficulty</label>
                <select
                  className="form-select"
                  name="difficulty"
                  value={problem.difficulty}
                  onChange={handleChange}
                >
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </div>
              <div className="mb-3">
                <label>Topics (comma-separated)</label>
                <input
                  className="form-control"
                  name="topics"
                  placeholder="Arrays, DP, Strings"
                  value={problem.topics || ""}
                  onChange={handleChange}
                />
              </div>
              <div className="mb-3">
                <label>Description</label>
                <textarea
                  rows="5"
                  className="form-control"
                  name="description"
                  value={problem.description}
                  onChange={handleChange}
                />
              </div>
              <div className="mb-3">
                <label>Input Format</label>
                <textarea
                  rows="2"
                  className="form-control"
                  name="inputFormat"
                  value={problem.inputFormat}
                  onChange={handleChange}
                />
              </div>
              <div className="mb-3">
                <label>Output Format</label>
                <textarea
                  rows="2"
                  className="form-control"
                  name="outputFormat"
                  value={problem.outputFormat}
                  onChange={handleChange}
                />
              </div>
              <div className="mb-3">
                <label>Constraints</label>
                <textarea
                  rows="2"
                  className="form-control"
                  name="constraints"
                  value={problem.constraints}
                  onChange={handleChange}
                />
              </div>
              <hr />
              <h5>Sample Test Cases</h5>
              <button className="btn btn-primary btn-sm mb-3" onClick={addSampleTest}>
                + Add Sample Test Case
              </button>
              {problem.sampleTests.map((test, index) => (
                <div key={index} className="border rounded p-3 mb-3">
                  <h6>Sample Test {index + 1}</h6>
                  <textarea
                    rows="2"
                    className="form-control mb-2"
                    placeholder="Input"
                    value={test.input}
                    onChange={(e) => updateSampleTest(index, "input", e.target.value)}
                  />
                  <textarea
                    rows="2"
                    className="form-control mb-2"
                    placeholder="Expected Output"
                    value={test.output}
                    onChange={(e) => updateSampleTest(index, "output", e.target.value)}
                  />
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => removeSampleTest(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <hr />
              <h5>Hidden Test Cases</h5>
              <button className="btn btn-dark btn-sm mb-3" onClick={addHiddenTest}>
                + Add Hidden Test Case
              </button>
              {problem.hiddenTests.map((test, index) => (
                <div key={index} className="border rounded p-3 mb-3">
                  <h6>Hidden Test {index + 1}</h6>
                  <textarea
                    rows="2"
                    className="form-control mb-2"
                    placeholder="Input"
                    value={test.input}
                    onChange={(e) => updateHiddenTest(index, "input", e.target.value)}
                  />
                  <textarea
                    rows="2"
                    className="form-control mb-2"
                    placeholder="Expected Output"
                    value={test.output}
                    onChange={(e) => updateHiddenTest(index, "output", e.target.value)}
                  />
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => removeHiddenTest(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="btn btn-success"
                onClick={() => {
                  const updatedProblem = {
                    ...problem,
                    sampleInput:
                      problem.sampleTests.length > 0
                        ? problem.sampleTests[0].input
                        : "",
                    sampleOutput:
                      problem.sampleTests.length > 0
                        ? problem.sampleTests[0].output
                        : "",
                  };
                  onSave(updatedProblem);
                }}
              >
                Save Problem
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
