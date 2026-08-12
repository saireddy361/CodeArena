import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

const SECTIONS = [
  { key: "basic", label: "comp.pm_tab_basic" },
  { key: "starters", label: "comp.pm_tab_starters" },
  { key: "hints", label: "comp.pm_tab_hints" },
  { key: "editorial", label: "comp.pm_tab_editorial" },
  { key: "tests", label: "comp.pm_tab_tests" },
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
  const { t } = useTranslation();
  return (
    <div className="pm-test-card">
      <div className="pm-test-card-head">
        <strong>{title}</strong>
        {canRemove && (
          <button type="button" className="pm-test-remove" onClick={onRemove}>
            {t("comp.pm_remove")}
          </button>
        )}
      </div>
      <div className="pm-test-grid">
        <Field label={t("comp.pm_input")}>
          <textarea
            rows={3}
            className="form-control pm-mono"
            placeholder={t("comp.pm_stdin_placeholder")}
            value={test.input}
            onChange={(e) => onChange("input", e.target.value)}
          />
        </Field>
        <Field label={t("comp.pm_expected_output")}>
          <textarea
            rows={3}
            className="form-control pm-mono"
            placeholder={t("comp.pm_stdout_placeholder")}
            value={test.output}
            onChange={(e) => onChange("output", e.target.value)}
          />
        </Field>
      </div>
    </div>
  );
}

export default function ProblemModal({ show, onClose, onSave, initialData }) {
  const { t } = useTranslation();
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
            <p className="pm-kicker">{initialData ? t("comp.pm_edit") : t("comp.pm_create")}</p>
            <h2 id="pm-title">
              {initialData
                ? t("comp.pm_edit_problem")
                : t("comp.pm_add_problem")}
            </h2>
            {!initialData && (
              <p className="pm-section-note" style={{ margin: "6px 0 0" }}>
                {t("comp.pm_same_builder_note")}
              </p>
            )}
          </div>
          <button
            type="button"
            className="pm-close"
            aria-label={t("comp.pm_close")}
            onClick={onClose}
          >
            ×
          </button>
        </header>

        {/* Tabs */}
        <nav className="pm-tabs" aria-label={t("comp.pm_sections")}>
          {SECTIONS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`pm-tab ${section === key ? "is-active" : ""}`}
              onClick={() => setSection(key)}
            >
              {t(label)}
            </button>
          ))}
        </nav>

        {/* Body */}
        <div className="pm-body">
          {section === "basic" && (
            <div className="pm-section">
              <Field label={t("comp.pm_title")}>
                <input
                  className="form-control"
                  name="title"
                  placeholder={t("comp.pm_two_sum_placeholder")}
                  value={problem.title}
                  onChange={handleChange}
                />
              </Field>

              <div className="pm-row-2">
                <Field label={t("comp.pm_difficulty")}>
                  <select
                    className="form-select"
                    name="difficulty"
                    value={problem.difficulty}
                    onChange={handleChange}
                  >
                    <option value="EASY">{t("comp.pm_diff_easy")}</option>
                    <option value="MEDIUM">{t("comp.pm_diff_medium")}</option>
                    <option value="HARD">{t("comp.pm_diff_hard")}</option>
                  </select>
                </Field>
                <Field label={t("comp.pm_points_xp")} hint={t("comp.pm_default_points", { points: defaultPointsHint })}>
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

              <Field label={t("comp.pm_topics")} hint={t("comp.pm_comma_separated")}>
                <input
                  className="form-control"
                  name="topics"
                  placeholder={t("comp.pm_topics_placeholder")}
                  value={problem.topics || ""}
                  onChange={handleChange}
                />
              </Field>

              <Field label={t("comp.pm_description")} hint={t("comp.pm_markdown_supported")}>
                <textarea
                  rows={5}
                  className="form-control"
                  name="description"
                  placeholder={t("comp.pm_statement_placeholder")}
                  value={problem.description}
                  onChange={handleChange}
                />
              </Field>

              <div className="pm-row-2">
                <Field label={t("comp.pm_input_format")}>
                  <textarea
                    rows={3}
                    className="form-control"
                    name="inputFormat"
                    value={problem.inputFormat}
                    onChange={handleChange}
                  />
                </Field>
                <Field label={t("comp.pm_output_format")}>
                  <textarea
                    rows={3}
                    className="form-control"
                    name="outputFormat"
                    value={problem.outputFormat}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <Field label={t("comp.pm_constraints")} hint={t("comp.pm_constraints_hint")}>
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
                {t("comp.pm_starters_note")}
              </p>
              {[
                ["starterCodeJava", "Java"],
                ["starterCodePython", "Python"],
                ["starterCodeCpp", "C++"],
                ["starterCodeC", "C"],
                ["starterCodeJavascript", "JavaScript"],
              ].map(([name, label]) => (
                <Field key={name} label={t("comp.pm_starter_tmpl", { lang: label })}>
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
                {t("comp.pm_hints_note")}
              </p>
              {["hint1", "hint2", "hint3"].map((name, i) => (
                <Field key={name} label={t("comp.pm_hint_num", { num: i + 1 })}>
                  <textarea
                    rows={2}
                    className="form-control"
                    name={name}
                    placeholder={t("comp.pm_hint_placeholder", { num: i + 1 })}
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
                label={t("comp.pm_fail_threshold")}
                hint={t("comp.pm_fail_threshold_hint")}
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
              <Field label={t("comp.pm_explanation")}>
                <textarea
                  rows={3}
                  className="form-control"
                  name="editorialExplanation"
                  value={problem.editorialExplanation || ""}
                  onChange={handleChange}
                />
              </Field>
              <Field label={t("comp.pm_algorithm")}>
                <textarea
                  rows={3}
                  className="form-control"
                  name="editorialAlgorithm"
                  value={problem.editorialAlgorithm || ""}
                  onChange={handleChange}
                />
              </Field>
              <Field label={t("comp.pm_complexity")}>
                <textarea
                  rows={2}
                  className="form-control"
                  name="editorialComplexity"
                  value={problem.editorialComplexity || ""}
                  onChange={handleChange}
                />
              </Field>
              <Field label={t("comp.pm_reference_solution")}>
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
                  <h3 className="pm-subhead">{t("comp.pm_sample_tests")}</h3>
                  <p className="pm-section-note">{t("comp.pm_sample_tests_note")}</p>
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
                  {t("comp.pm_add_sample")}
                </button>
              </div>
              {problem.sampleTests.map((test, index) => (
                <TestCard
                  key={`s-${index}`}
                  title={t("comp.pm_sample_title", { num: index + 1 })}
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
                  <h3 className="pm-subhead">{t("comp.pm_hidden_tests")}</h3>
                  <p className="pm-section-note">
                    {t("comp.pm_hidden_tests_note")}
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
                  {t("comp.pm_add_hidden")}
                </button>
              </div>
              {problem.hiddenTests.map((test, index) => (
                <TestCard
                  key={`h-${index}`}
                  title={t("comp.pm_hidden_title", { num: index + 1 })}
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
            {t("comp.pm_cancel")}
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            {initialData ? t("comp.pm_save_changes") : t("comp.pm_create_problem")}
          </button>
        </footer>
      </div>
    </div>
  );
}
