import { useState, useEffect } from "react";

const SECTIONS = [
  { key: "basic", label: "Basic" },
  { key: "starters", label: "Starters" },
  { key: "hints", label: "Hints" },
  { key: "editorial", label: "Editorial" },
  { key: "tests", label: "Tests" },
];

const emptyForm = () => ({
  title: "",
  difficulty: "EASY",
  points: "",
  description: "",
  inputFormat: "",
  outputFormat: "",
  constraints: "",
  sampleInput: "",
  sampleOutput: "",
  topics: "",
  starterCodeJava: "",
  starterCodePython: "",
  starterCodeCpp: "",
  starterCodeC: "",
  starterCodeJavascript: "",
  hint1: "",
  hint2: "",
  hint3: "",
  editorialExplanation: "",
  editorialAlgorithm: "",
  editorialComplexity: "",
  editorialSolution: "",
  editorialFailThreshold: 3,
  sampleTests: [{ input: "", output: "" }],
  hiddenTests: [{ input: "", output: "" }],
});

function Field({ label, hint, children, className = "" }) {
  return (
    <div className={`pm-field ${className}`.trim()}>
      {label && (
        <label className="pm-label">
          {label}
          {hint && <span className="pm-hint">{hint}</span>}
        </label>
      )}
      {children}
    </div>
  );
}

function TestCard({ title, test, onChange, onRemove, canRemove }) {
  return (
    <div className="pm-test-card">
      <div className="pm-test-card-head">
        <strong>{title}</strong>
        {canRemove && (
          <button type="button" className="pm-test-remove" onClick={onRemove}>
            Remove
          </button>
        )}
      </div>
      <div className="pm-test-grid">
        <Field label="Input">
          <textarea
            rows={3}
            className="form-control pm-mono"
            placeholder="stdin input"
            value={test.input}
            onChange={(e) => onChange("input", e.target.value)}
          />
        </Field>
        <Field label="Expected output">
          <textarea
            rows={3}
            className="form-control pm-mono"
            placeholder="expected stdout"
            value={test.output}
            onChange={(e) => onChange("output", e.target.value)}
          />
        </Field>
      </div>
    </div>
  );
}

export default function ProblemModal({ show, onClose, onSave, initialData }) {
  const [problem, setProblem] = useState(emptyForm());
  const [section, setSection] = useState("basic");

  useEffect(() => {
    if (!show) return;
    if (initialData) {
      const mapTests = (tests) =>
        (tests || []).map((t) => ({
          input: t.input || "",
          output: t.output || t.expectedOutput || "",
        }));
      const samples = mapTests(initialData.sampleTests);
      const hidden = mapTests(initialData.hiddenTests);
      setProblem({
        ...emptyForm(),
        ...initialData,
        points: initialData.points ?? "",
        topics: initialData.topics || "",
        sampleTests: samples.length > 0 ? samples : [{ input: "", output: "" }],
        hiddenTests: hidden.length > 0 ? hidden : [{ input: "", output: "" }],
        editorialFailThreshold: initialData.editorialFailThreshold ?? 3,
      });
    } else {
      setProblem(emptyForm());
    }
    setSection("basic");
  }, [initialData, show]);

  if (!show) return null;

  const handleChange = (e) => {
    setProblem({ ...problem, [e.target.name]: e.target.value });
  };

  const defaultPointsHint =
    problem.difficulty === "EASY"
      ? 10
      : problem.difficulty === "MEDIUM"
      ? 25
      : 50;

  const save = () => {
    const pointsVal =
      problem.points === "" || problem.points == null
        ? null
        : Number(problem.points);
    const toDto = (tests) =>
      (tests || []).map((t) => ({
        input: t.input,
        expectedOutput: t.expectedOutput || t.output || "",
      }));
    onSave({
      ...problem,
      points: Number.isFinite(pointsVal) ? pointsVal : null,
      editorialFailThreshold: Number(problem.editorialFailThreshold || 3),
      sampleTests: toDto(problem.sampleTests),
      hiddenTests: toDto(problem.hiddenTests),
      sampleInput:
        problem.sampleTests.length > 0 ? problem.sampleTests[0].input : "",
      sampleOutput:
        problem.sampleTests.length > 0 ? problem.sampleTests[0].output : "",
    });
  };

  return (
    <div className="pm-overlay" role="presentation" onClick={onClose}>
      <div
        className="pm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pm-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="pm-header">
          <div>
            <p className="pm-kicker">{initialData ? "Edit" : "Create"}</p>
            <h2 id="pm-title">
              {initialData
                ? "Edit problem"
                : "Add problem"}
            </h2>
            {!initialData && (
              <p className="pm-section-note" style={{ margin: "6px 0 0" }}>
                Same builder as admin: statement, starters, hints, editorial, sample &amp; hidden tests.
              </p>
            )}
          </div>
          <button
            type="button"
            className="pm-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        {/* Tabs */}
        <nav className="pm-tabs" aria-label="Problem sections">
          {SECTIONS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`pm-tab ${section === key ? "is-active" : ""}`}
              onClick={() => setSection(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Body */}
        <div className="pm-body">
          {section === "basic" && (
            <div className="pm-section">
              <Field label="Title">
                <input
                  className="form-control"
                  name="title"
                  placeholder="e.g. Two Sum"
                  value={problem.title}
                  onChange={handleChange}
                />
              </Field>

              <div className="pm-row-2">
                <Field label="Difficulty">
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
                </Field>
                <Field label="Points / XP" hint={`default ${defaultPointsHint}`}>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    name="points"
                    placeholder={String(defaultPointsHint)}
                    value={problem.points}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <Field label="Topics" hint="comma-separated">
                <input
                  className="form-control"
                  name="topics"
                  placeholder="Arrays, DP, Strings"
                  value={problem.topics || ""}
                  onChange={handleChange}
                />
              </Field>

              <Field label="Description" hint="Markdown supported">
                <textarea
                  rows={5}
                  className="form-control"
                  name="description"
                  placeholder="Problem statement…"
                  value={problem.description}
                  onChange={handleChange}
                />
              </Field>

              <div className="pm-row-2">
                <Field label="Input format">
                  <textarea
                    rows={3}
                    className="form-control"
                    name="inputFormat"
                    value={problem.inputFormat}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Output format">
                  <textarea
                    rows={3}
                    className="form-control"
                    name="outputFormat"
                    value={problem.outputFormat}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <Field label="Constraints" hint="one per line preferred">
                <textarea
                  rows={3}
                  className="form-control pm-mono"
                  name="constraints"
                  placeholder={"- 1 <= N <= 1000\n- |A_i| <= 10^9"}
                  value={problem.constraints}
                  onChange={handleChange}
                />
              </Field>
            </div>
          )}

          {section === "starters" && (
            <div className="pm-section">
              <p className="pm-section-note">
                Optional templates loaded when the user opens this problem.
              </p>
              {[
                ["starterCodeJava", "Java"],
                ["starterCodePython", "Python"],
                ["starterCodeCpp", "C++"],
                ["starterCodeC", "C"],
                ["starterCodeJavascript", "JavaScript"],
              ].map(([name, label]) => (
                <Field key={name} label={`${label} starter`}>
                  <textarea
                    rows={5}
                    className="form-control pm-mono"
                    name={name}
                    value={problem[name] || ""}
                    onChange={handleChange}
                  />
                </Field>
              ))}
            </div>
          )}

          {section === "hints" && (
            <div className="pm-section">
              <p className="pm-section-note">
                Hints unlock one at a time when the user requests them.
              </p>
              {["hint1", "hint2", "hint3"].map((name, i) => (
                <Field key={name} label={`Hint ${i + 1}`}>
                  <textarea
                    rows={2}
                    className="form-control"
                    name={name}
                    placeholder={`Hint ${i + 1}…`}
                    value={problem[name] || ""}
                    onChange={handleChange}
                  />
                </Field>
              ))}
            </div>
          )}

          {section === "editorial" && (
            <div className="pm-section">
              <Field
                label="Fail threshold"
                hint="failed attempts before editorial unlocks"
              >
                <input
                  type="number"
                  min="1"
                  className="form-control"
                  name="editorialFailThreshold"
                  value={problem.editorialFailThreshold ?? 3}
                  onChange={handleChange}
                  style={{ maxWidth: 160 }}
                />
              </Field>
              <Field label="Explanation">
                <textarea
                  rows={3}
                  className="form-control"
                  name="editorialExplanation"
                  value={problem.editorialExplanation || ""}
                  onChange={handleChange}
                />
              </Field>
              <Field label="Algorithm">
                <textarea
                  rows={3}
                  className="form-control"
                  name="editorialAlgorithm"
                  value={problem.editorialAlgorithm || ""}
                  onChange={handleChange}
                />
              </Field>
              <Field label="Complexity">
                <textarea
                  rows={2}
                  className="form-control"
                  name="editorialComplexity"
                  value={problem.editorialComplexity || ""}
                  onChange={handleChange}
                />
              </Field>
              <Field label="Reference solution">
                <textarea
                  rows={7}
                  className="form-control pm-mono"
                  name="editorialSolution"
                  value={problem.editorialSolution || ""}
                  onChange={handleChange}
                />
              </Field>
            </div>
          )}

          {section === "tests" && (
            <div className="pm-section">
              <div className="pm-tests-head">
                <div>
                  <h3 className="pm-subhead">Sample tests</h3>
                  <p className="pm-section-note">Visible to users when they run code.</p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    setProblem({
                      ...problem,
                      sampleTests: [
                        ...problem.sampleTests,
                        { input: "", output: "" },
                      ],
                    })
                  }
                >
                  + Add sample
                </button>
              </div>
              {problem.sampleTests.map((test, index) => (
                <TestCard
                  key={`s-${index}`}
                  title={`Sample ${index + 1}`}
                  test={test}
                  canRemove={problem.sampleTests.length > 1}
                  onRemove={() =>
                    setProblem({
                      ...problem,
                      sampleTests: problem.sampleTests.filter(
                        (_, i) => i !== index
                      ),
                    })
                  }
                  onChange={(field, value) => {
                    const tests = [...problem.sampleTests];
                    tests[index] = { ...tests[index], [field]: value };
                    setProblem({ ...problem, sampleTests: tests });
                  }}
                />
              ))}

              <div className="pm-tests-head pm-tests-head-spaced">
                <div>
                  <h3 className="pm-subhead">Hidden tests</h3>
                  <p className="pm-section-note">
                    Used only on full submit (not shown while running samples).
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() =>
                    setProblem({
                      ...problem,
                      hiddenTests: [
                        ...problem.hiddenTests,
                        { input: "", output: "" },
                      ],
                    })
                  }
                >
                  + Add hidden
                </button>
              </div>
              {problem.hiddenTests.map((test, index) => (
                <TestCard
                  key={`h-${index}`}
                  title={`Hidden ${index + 1}`}
                  test={test}
                  canRemove={problem.hiddenTests.length > 1}
                  onRemove={() =>
                    setProblem({
                      ...problem,
                      hiddenTests: problem.hiddenTests.filter(
                        (_, i) => i !== index
                      ),
                    })
                  }
                  onChange={(field, value) => {
                    const tests = [...problem.hiddenTests];
                    tests[index] = { ...tests[index], [field]: value };
                    setProblem({ ...problem, hiddenTests: tests });
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="pm-footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            {initialData ? "Save changes" : "Create problem"}
          </button>
        </footer>
      </div>
    </div>
  );
}
