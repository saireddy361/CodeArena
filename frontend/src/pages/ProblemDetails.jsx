import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import Editor from "@monaco-editor/react";
import { notify } from "../utils/notify";
import SubmissionResultModal from "../components/common/SubmissionResultModal";
import ConfirmModal from "../components/ConfirmModal";
import TestCaseCard from "../components/problem/TestCaseCard";
import ThemeToggle from "../components/ThemeToggle";
import MarkdownContent from "../components/MarkdownContent";
import "../styles/problem.css";

const DEFAULT_TEMPLATES = {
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

const SPLIT_H_KEY = "codearena-problem-left-pct";
const SPLIT_V_KEY = "codearena-problem-bottom-px";
const SPLIT_COLLAPSED_KEY = "codearena-problem-bottom-collapsed";
const LEFT_DEFAULT_PCT = 42;
const LEFT_MIN_PCT = 22;
const LEFT_MAX_PCT = 70;
const BOTTOM_DEFAULT_PX = 220;
const BOTTOM_MIN_PX = 140;
const BOTTOM_MAX_PX = 480;
const BOTTOM_COLLAPSED_PX = 0;

function readUserSplit(key, fallback, min, max) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null || raw === "") return fallback;
    const v = Number(raw);
    if (!Number.isFinite(v)) return fallback;
    return Math.min(max, Math.max(min, v));
  } catch {
    return fallback;
  }
}

export default function ProblemDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [problem, setProblem] = useState(null);
  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES);
  const [language, setLanguage] = useState("Java");
  const [codes, setCodes] = useState({ ...DEFAULT_TEMPLATES });
  const [code, setCode] = useState(DEFAULT_TEMPLATES.Java);
  const [customInput, setCustomInput] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [bottomTab, setBottomTab] = useState("tests");
  const [output, setOutput] = useState("");
  const [testResults, setTestResults] = useState([]);
  const [running, setRunning] = useState(false);
  const [activeTab, setActiveTab] = useState("description");
  const [showResult, setShowResult] = useState(false);
  const [judgeResult, setJudgeResult] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [unlockingHint, setUnlockingHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showTestDetails, setShowTestDetails] = useState(false);
  const [leftPct, setLeftPct] = useState(() =>
    readUserSplit(SPLIT_H_KEY, LEFT_DEFAULT_PCT, LEFT_MIN_PCT, LEFT_MAX_PCT)
  );
  const [bottomPx, setBottomPx] = useState(() =>
    readUserSplit(SPLIT_V_KEY, BOTTOM_DEFAULT_PX, BOTTOM_MIN_PX, BOTTOM_MAX_PX)
  );
  const [bottomCollapsed, setBottomCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SPLIT_COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [isHResizing, setIsHResizing] = useState(false);
  const [isVResizing, setIsVResizing] = useState(false);

  const editorRef = useRef(null);
  const runningRef = useRef(false);
  const submittingRef = useRef(false);
  const bodyRef = useRef(null);
  const rightRef = useRef(null);
  const bottomPanelRef = useRef(null);
  const hDragRef = useRef(false);
  const vDragRef = useRef(false);

  const stateRef = useRef({});
  stateRef.current = {
    language,
    code,
    customInput,
    problem,
    templates,
    codes,
    running,
    submitting,
  };

  const loadProblem = useCallback(async (opts = { resetCode: false }) => {
    try {
      setLoadError(null);
      const res = await api.get(`/problems/${id}`);
      const p = res.data.data;
      if (!p) { setLoadError("Problem not found"); return; }
      setProblem(p);

      const nextTemplates = { ...DEFAULT_TEMPLATES };
      if (p.starterCodeJava) nextTemplates.Java = p.starterCodeJava;
      if (p.starterCodePython) nextTemplates.Python = p.starterCodePython;
      if (p.starterCodeCpp) nextTemplates["C++"] = p.starterCodeCpp;
      if (p.starterCodeC) nextTemplates.C = p.starterCodeC;
      if (p.starterCodeJavascript) nextTemplates.JavaScript = p.starterCodeJavascript;
      if (p.starterCodes) {
        Object.entries(p.starterCodes).forEach(([lang, src]) => {
          if (src) nextTemplates[lang] = src;
        });
      }
      setTemplates(nextTemplates);
      if (opts.resetCode) {
        setCodes(nextTemplates);
        setCode(nextTemplates[stateRef.current.language] || nextTemplates.Java);
      }
    } catch (err) {
      console.log(err);
      const msg = err.response?.data?.message || err.message || "Failed to load problem";
      setLoadError(msg);
      notify.error(msg);
    }
  }, [id]);

  const scrollToResults = useCallback(() => {
    requestAnimationFrame(() => {
      bottomPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
      const panel = bottomPanelRef.current?.querySelector(".problem-panel");
      if (panel) panel.scrollTop = 0;
    });
  }, []);

  const runCode = useCallback(async () => {
    const { problem: p, language: lang, code: src, customInput: stdin } =
      stateRef.current;
    if (!p || runningRef.current) return;
    try {
      runningRef.current = true;
      setRunning(true);
      setOutput("Running...");
      setTestResults([]);
      setBottomTab(stdin.trim() !== "" ? "output" : "tests");
      scrollToResults();

      if (stdin.trim() !== "") {
        const response = await api.post("/code/run", {
          language: lang,
          sourceCode: src,
          stdin,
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
        const response = await api.post("/code/run-samples", {
          problemId: p.id,
          language: lang,
          sourceCode: src,
        });
        setTestResults(response.data.results || []);
        setOutput("");
        setBottomTab("tests");
      }
      scrollToResults();
    } catch (err) {
      console.log(err);
      setOutput("Unable to execute code.");
      setTestResults([]);
      setBottomTab("output");
      scrollToResults();
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [scrollToResults]);

  const requestSubmit = useCallback(() => {
    const { problem: p, code: src } = stateRef.current;
    if (!p || submittingRef.current || runningRef.current) return;
    if (!src?.trim()) {
      notify.error("Write some code before submitting");
      return;
    }
    setShowSubmitConfirm(true);
  }, []);

  const dismissResult = useCallback(() => {
    setJudgeResult(null);
    setShowTestDetails(false);
    setBottomTab("tests");
  }, []);

  const submitSolution = useCallback(async () => {
    const { problem: p, language: lang, code: src } = stateRef.current;
    if (!p || submittingRef.current) return;
    setShowSubmitConfirm(false);
    try {
      submittingRef.current = true;
      setSubmitting(true);
      const response = await api.post("/submissions", {
        problemId: p.id,
        language: lang,
        sourceCode: src,
      });
      const data = response.data.data;
      setJudgeResult(data);
      setShowResult(false);
      setShowTestDetails(false);
      setBottomCollapsed(false);
      setBottomTab("submission");
      requestAnimationFrame(() => layoutEditor());

      if (data?.firstSolve && data?.xpAwarded > 0) {
        notify.success(`+${data.xpAwarded} XP! Total: ${data.totalScore} XP`);
      }
      if (data?.newBadges?.length) {
        data.newBadges.forEach((b) => notify.success(`Badge unlocked: ${b}`));
      }

      loadProblem();
    } catch (err) {
      console.log(err);
      notify.error("Submission Failed");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [loadProblem]);

  const resetCode = () => {
    setCode(templates[language]);
    setCodes({
      ...codes,
      [language]: templates[language],
    });
  };

  const layoutEditor = useCallback(() => {
    requestAnimationFrame(() => {
      editorRef.current?.layout?.();
    });
  }, []);

  const toggleBottomPanel = useCallback(() => {
    setBottomCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SPLIT_COLLAPSED_KEY, String(next));
      } catch {}
      return next;
    });
    requestAnimationFrame(() => layoutEditor());
  }, [layoutEditor]);

  useEffect(() => {
    loadProblem({ resetCode: true });
  }, [loadProblem]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (isMod && e.key === "`") {
        e.preventDefault();
        toggleBottomPanel();
        return;
      }
      if (!isMod || e.key !== "Enter") return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "textarea" && !e.target.closest(".monaco-editor")) {
      }
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) {
        requestSubmit();
      } else {
        runCode();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [runCode, requestSubmit, toggleBottomPanel]);

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
      () => runCode()
    );
    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
      () => requestSubmit()
    );
    editor.layout();
  };

  const onHSplitterDown = (e) => {
    e.preventDefault();
    hDragRef.current = true;
    setIsHResizing(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onHSplitterMove = (e) => {
    if (!hDragRef.current || !bodyRef.current) return;
    const rect = bodyRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    let pct = ((e.clientX - rect.left) / rect.width) * 100;
    pct = Math.min(LEFT_MAX_PCT, Math.max(LEFT_MIN_PCT, pct));
    setLeftPct(pct);
    layoutEditor();
  };

  const onHSplitterUp = (e) => {
    if (!hDragRef.current) return;
    hDragRef.current = false;
    setIsHResizing(false);
    if (bodyRef.current) {
      const rect = bodyRef.current.getBoundingClientRect();
      let pct = ((e.clientX - rect.left) / rect.width) * 100;
      pct = Math.min(LEFT_MAX_PCT, Math.max(LEFT_MIN_PCT, pct));
      setLeftPct(pct);
      try {
        localStorage.setItem(SPLIT_H_KEY, String(pct));
      } catch {}
    }
    layoutEditor();
  };

  const onVSplitterDown = (e) => {
    e.preventDefault();
    vDragRef.current = true;
    setIsVResizing(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onVSplitterMove = (e) => {
    if (!vDragRef.current || !rightRef.current) return;
    const rect = rightRef.current.getBoundingClientRect();
    if (rect.height <= 0) return;
    let h = rect.bottom - e.clientY;
    h = Math.min(BOTTOM_MAX_PX, Math.max(BOTTOM_MIN_PX, h));
    const maxByParent = Math.max(BOTTOM_MIN_PX, rect.height - 160);
    h = Math.min(h, maxByParent);
    setBottomPx(h);
    layoutEditor();
  };

  const onVSplitterUp = (e) => {
    if (!vDragRef.current) return;
    vDragRef.current = false;
    setIsVResizing(false);
    if (rightRef.current) {
      const rect = rightRef.current.getBoundingClientRect();
      let h = rect.bottom - e.clientY;
      h = Math.min(BOTTOM_MAX_PX, Math.max(BOTTOM_MIN_PX, h));
      const maxByParent = Math.max(BOTTOM_MIN_PX, rect.height - 160);
      h = Math.min(h, maxByParent);
      try {
        localStorage.setItem(SPLIT_V_KEY, String(h));
      } catch {}
    }
    layoutEditor();
  };

  useEffect(() => {
    if (!isHResizing && !isVResizing) return undefined;
    const prev = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = isHResizing ? "col-resize" : "row-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = prev;
      document.body.style.userSelect = prevUserSelect;
    };
  }, [isHResizing, isVResizing]);

  const unlockHint = async () => {
    try {
      setUnlockingHint(true);
      const res = await api.post(`/problems/${id}/hints/unlock`);
      const data = res.data.data;
      if (data?.hintText) {
        notify.success(`Hint ${data.hintNumber} unlocked`);
      } else {
        notify.info("No more hints available");
      }
      await loadProblem();
    } catch (err) {
      console.log(err);
      notify.error("Could not unlock hint");
    } finally {
      setUnlockingHint(false);
    }
  };

  if (!problem && !loadError)
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh", background: "var(--neu-bg)" }}
      >
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );

  if (loadError)
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh", background: "var(--neu-bg)", flexDirection: "column", gap: 16 }}
      >
        <div style={{ fontSize: "2.5rem" }}>⚠️</div>
        <h3 style={{ color: "var(--heading)", margin: 0 }}>Unable to load problem</h3>
        <p style={{ color: "var(--text-muted)", maxWidth: 400, textAlign: "center" }}>{loadError}</p>
        <div className="d-flex gap-2">
          <button className="btn btn-primary" onClick={() => { setLoadError(null); loadProblem({ resetCode: true }); }}>
            Retry
          </button>
          <button className="btn btn-outline-secondary" onClick={() => navigate("/problems")}>
            Back to problems
          </button>
        </div>
      </div>
    );

  const diffClass =
    problem.difficulty === "EASY"
      ? "badge bg-success"
      : problem.difficulty === "MEDIUM"
      ? "badge bg-warning text-dark"
      : "badge bg-danger";

  const hintsUnlocked = problem.hintsUnlocked ?? 0;
  const hintsAvailable = problem.hintsAvailable ?? 0;
  const canUnlockMore = hintsUnlocked < hintsAvailable;

  const unlockedHints = [];
  if (hintsUnlocked >= 1 && problem.hint1) unlockedHints.push({ n: 1, text: problem.hint1 });
  if (hintsUnlocked >= 2 && problem.hint2) unlockedHints.push({ n: 2, text: problem.hint2 });
  if (hintsUnlocked >= 3 && problem.hint3) unlockedHints.push({ n: 3, text: problem.hint3 });

  const effectiveBottomPx = bottomCollapsed ? BOTTOM_COLLAPSED_PX : bottomPx;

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
          {problem.points != null && (
            <span className="badge bg-info text-dark">{problem.points} XP</span>
          )}
          {problem.solved && <span className="badge bg-success">Solved</span>}
        </div>
        <ThemeToggle />
      </div>

      <div
        className={`problem-body ${isHResizing ? "is-h-resizing" : ""} ${isVResizing ? "is-v-resizing" : ""}`}
        ref={bodyRef}
      >
        <div
          className="problem-left"
          style={{ width: `${leftPct}%`, flex: `0 0 ${leftPct}%` }}
        >
          <div className="problem-left-inner">
            <div className="problem-tabs mb-3" style={{ gap: 8 }}>
              <button
                className={`btn btn-sm ${activeTab === "description" ? "active-tab" : ""}`}
                onClick={() => setActiveTab("description")}
              >
                Description
              </button>
              <button
                className={`btn btn-sm ${activeTab === "hints" ? "active-tab" : ""}`}
                onClick={() => setActiveTab("hints")}
              >
                Hints ({hintsUnlocked}/{hintsAvailable})
              </button>
              <button
                className={`btn btn-sm ${activeTab === "editorial" ? "active-tab" : ""}`}
                onClick={() => setActiveTab("editorial")}
              >
                Editorial
              </button>
            </div>

            {activeTab === "description" && (
              <>
                <h5>Description</h5>
                <MarkdownContent content={problem.description} />
                <hr />
                <h5>Input Format</h5>
                <MarkdownContent content={problem.inputFormat} />
                <hr />
                <h5>Output Format</h5>
                <MarkdownContent content={problem.outputFormat} />
                <hr />
                <h5>Constraints</h5>
                <div className="problem-constraints">
                  <MarkdownContent content={problem.constraints || "—"} />
                </div>
                <h5>Sample Input</h5>
                <div className="problem-code-block">
                  <pre className="mb-0">{problem.sampleInput}</pre>
                </div>
                <h5>Sample Output</h5>
                <div className="problem-code-block">
                  <pre className="mb-0">{problem.sampleOutput}</pre>
                </div>
              </>
            )}

            {activeTab === "hints" && (
              <div>
                <p className="text-muted">
                  Hints unlock one at a time. Use them only when you are stuck.
                </p>
                {unlockedHints.length === 0 && (
                  <p className="text-secondary">No hints unlocked yet.</p>
                )}
                {unlockedHints.map((h) => (
                  <div key={h.n} className="hint-card mb-3">
                    <h6>Hint {h.n}</h6>
                    <MarkdownContent content={h.text} />
                  </div>
                ))}
                {canUnlockMore ? (
                  <button
                    className="btn btn-warning btn-sm"
                    onClick={unlockHint}
                    disabled={unlockingHint}
                  >
                    {unlockingHint ? "Unlocking…" : `Unlock Hint ${hintsUnlocked + 1}`}
                  </button>
                ) : hintsAvailable === 0 ? (
                  <p className="text-muted">No hints available for this problem.</p>
                ) : (
                  <p className="text-success">All hints unlocked.</p>
                )}
              </div>
            )}

            {activeTab === "editorial" && (
              <div>
                {problem.editorialUnlocked ? (
                  <>
                    <h5>Explanation</h5>
                    <MarkdownContent content={problem.editorialExplanation || "—"} />
                    <hr />
                    <h5>Algorithm</h5>
                    <MarkdownContent content={problem.editorialAlgorithm || "—"} />
                    <hr />
                    <h5>Complexity</h5>
                    <MarkdownContent content={problem.editorialComplexity || "—"} />
                    <hr />
                    <h5>Reference Solution</h5>
                    <div className="problem-code-block">
                      <pre className="mb-0">
                        {problem.editorialSolution || "—"}
                      </pre>
                    </div>
                  </>
                ) : (
                  <div className="editorial-locked">
                    <h5>🔒 Editorial Locked</h5>
                    <p className="text-muted">
                      Unlock by solving the problem, or after{" "}
                      <strong>
                        {problem.editorialFailThreshold ?? 3}
                      </strong>{" "}
                      failed attempts.
                    </p>
                    <p>
                      Failed attempts so far:{" "}
                      <strong>{problem.failCount ?? 0}</strong> /{" "}
                      {problem.editorialFailThreshold ?? 3}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div
          className="problem-splitter-h"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize description and editor panels"
          aria-valuenow={Math.round(leftPct)}
          tabIndex={0}
          onPointerDown={onHSplitterDown}
          onPointerMove={onHSplitterMove}
          onPointerUp={onHSplitterUp}
          onPointerCancel={onHSplitterUp}
          onDoubleClick={() => {
            setLeftPct(LEFT_DEFAULT_PCT);
            try {
              localStorage.setItem(SPLIT_H_KEY, String(LEFT_DEFAULT_PCT));
            } catch {}
            layoutEditor();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setLeftPct((p) => {
                const next = Math.max(LEFT_MIN_PCT, p - 2);
                try {
                  localStorage.setItem(SPLIT_H_KEY, String(next));
                } catch {}
                return next;
              });
              layoutEditor();
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setLeftPct((p) => {
                const next = Math.min(LEFT_MAX_PCT, p + 2);
                try {
                  localStorage.setItem(SPLIT_H_KEY, String(next));
                } catch {}
                return next;
              });
              layoutEditor();
            }
          }}
        >
          <span className="problem-splitter-h-grip" />
        </div>

        <div className="problem-right" ref={rightRef}>
          <div className="problem-editor-bar">
            <select
              className="form-select"
              value={language}
              onChange={(e) => {
                const newLanguage = e.target.value;
                setLanguage(newLanguage);
                setCode(codes[newLanguage] || templates[newLanguage]);
              }}
            >
              <option>Java</option>
              <option>Python</option>
              <option>C++</option>
              <option>C</option>
              <option>JavaScript</option>
            </select>
            <button className="btn btn-sm" type="button" onClick={resetCode}>
              Reset Code
            </button>
            <button
              className="btn btn-sm btn-outline-secondary"
              type="button"
              onClick={toggleBottomPanel}
              title={bottomCollapsed ? "Show panel (Ctrl+`)" : "Hide panel (Ctrl+`)"}
              style={{ marginLeft: "auto" }}
            >
              {bottomCollapsed ? "⊡" : "▃"}
            </button>
            <button
              type="button"
              className={`btn ${running ? "btn-outline-secondary" : "btn-primary"} btn-sm`}
              onClick={runCode}
              disabled={running || submitting}
              style={{ minWidth: 90 }}
            >
              {running ? "Running…" : "▶ Run"}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={requestSubmit}
              disabled={running || submitting}
              style={{ minWidth: 90 }}
            >
              {submitting ? "Submitting…" : "✓ Submit"}
            </button>
          </div>

          <div className="problem-editor-wrap">
            <Editor
              height="100%"
              language={monacoLanguage[language]}
              theme="vs-dark"
              value={code}
              onMount={handleEditorMount}
              onChange={(value) => {
                setCode(value ?? "");
                setCodes({
                  ...codes,
                  [language]: value ?? "",
                });
              }}
              options={{
                minimap: { enabled: false },
                fontSize: 15,
                fontFamily: "JetBrains Mono, Consolas, monospace",
                automaticLayout: true,
                scrollBeyondLastLine: false,
                wordWrap: "on",
                lineNumbers: "on",
                tabSize: 4,
                padding: { top: 15 },
                roundedSelection: true,
                cursorBlinking: "smooth",
                smoothScrolling: true,
                mouseWheelZoom: true,
                scrollbar: {
                  vertical: "auto",
                  horizontal: "auto",
                  verticalScrollbarSize: 12,
                  horizontalScrollbarSize: 12,
                  alwaysConsumeMouseWheel: false,
                },
              }}
            />
          </div>

          <div className="problem-custom-input">
            <button
              className="btn btn-outline-info btn-sm"
              type="button"
              onClick={() => setShowCustomInput(!showCustomInput)}
            >
              {showCustomInput ? "Hide Custom Input ▲" : "Custom Input ▼"}
            </button>
            {showCustomInput && (
              <textarea
                className="form-control mt-2"
                rows={3}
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

          <div
            className={`problem-splitter-v ${bottomCollapsed ? "is-collapsed" : ""}`}
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize editor and test results"
            aria-valuenow={effectiveBottomPx}
            tabIndex={0}
            onPointerDown={onVSplitterDown}
            onPointerMove={onVSplitterMove}
            onPointerUp={onVSplitterUp}
            onPointerCancel={onVSplitterUp}
            onDoubleClick={() => {
              setBottomPx(BOTTOM_DEFAULT_PX);
              try {
                localStorage.setItem(SPLIT_V_KEY, String(BOTTOM_DEFAULT_PX));
              } catch {}
              layoutEditor();
            }}
          >
            <span className="problem-splitter-v-grip" />
          </div>

          <div
            ref={bottomPanelRef}
            className={`problem-bottom ${bottomCollapsed ? "is-collapsed" : ""}`}
            style={{
              height: effectiveBottomPx,
              flex: `0 0 ${effectiveBottomPx}px`,
            }}
          >
            <div className="problem-tabs problem-bottom-tabs">
              <button
                type="button"
                className={`btn ${bottomTab === "tests" ? "active-tab" : ""}`}
                onClick={() => { setBottomCollapsed(false); setBottomTab("tests"); }}
              >
                Test Cases
                {testResults.length > 0 && (
                  <span className="tab-badge">
                    {testResults.filter((t) => t.passed).length}/{testResults.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                className={`btn ${bottomTab === "output" ? "active-tab" : ""}`}
                onClick={() => { setBottomCollapsed(false); setBottomTab("output"); }}
              >
                Output
              </button>
              <button
                type="button"
                className={`btn ${bottomTab === "console" ? "active-tab" : ""}`}
                onClick={() => { setBottomCollapsed(false); setBottomTab("console"); }}
              >
                Console
              </button>
              <button
                type="button"
                className={`btn ${bottomTab === "submission" ? "active-tab" : ""}`}
                onClick={() => { setBottomCollapsed(false); setBottomTab("submission"); }}
                disabled={!judgeResult}
              >
                Result
                {judgeResult && (
                  <span className={`tab-badge ${judgeResult.status === "ACCEPTED" ? "tab-badge-pass" : "tab-badge-fail"}`}>
                    {judgeResult.status === "ACCEPTED" ? "PASS" : "FAIL"}
                  </span>
                )}
              </button>
              <div style={{ flex: 1 }} />
              <button
                type="button"
                className="btn btn-sm btn-ghost problem-collapse-btn"
                onClick={toggleBottomPanel}
                title={bottomCollapsed ? "Show panel (Ctrl+`)" : "Hide panel (Ctrl+`)"}
              >
                {bottomCollapsed ? "▲" : "▼"}
              </button>
            </div>

            <div className="problem-panel">
              {bottomTab === "tests" && (
                <div>
                  <h6 className="mb-2" style={{ color: "var(--heading)" }}>
                    Visible Test Cases
                  </h6>
                  <div className="mt-2">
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
                      <div className="problem-panel-hint">
                        Run code to see sample test results.
                      </div>
                    )}
                  </div>
                </div>
              )}
              {bottomTab === "output" && (
                <pre className="problem-panel-output">
                  {output || "No output yet."}
                </pre>
              )}
              {bottomTab === "console" && (
                <pre className="problem-panel-output">
                  Status: {running ? "Running…" : "Ready"}
                  {"\n"}Language: {language}
                  {"\n"}Press Run Code or Ctrl+Enter to execute.
                </pre>
              )}
              {bottomTab === "submission" && judgeResult && (
                <div className="submission-compact">
                  <div className={`submission-compact-header ${judgeResult.status === "ACCEPTED" ? "sc-accepted" : "sc-rejected"}`}>
                    <div className="sc-left">
                      <div className="sc-status">
                        {judgeResult.status === "ACCEPTED" ? "✓" : "✗"} {judgeResult.status === "ACCEPTED" ? "Accepted" : "Failed"}
                      </div>
                      <div className="sc-passed">
                        {judgeResult.passed ?? 0} / {judgeResult.total ?? 0} test cases passed
                      </div>
                    </div>
                    {judgeResult.status === "ACCEPTED" && (
                      <div className="sc-badge sc-badge-pass">Accepted</div>
                    )}
                  </div>
                  <div className="sc-metrics">
                    <div className="sc-metric">
                      <span className="sc-metric-label">Runtime</span>
                      <span className="sc-metric-value">{judgeResult.runtime != null ? `${judgeResult.runtime} s` : "—"}</span>
                    </div>
                    <div className="sc-metric">
                      <span className="sc-metric-label">Memory</span>
                      <span className="sc-metric-value">{judgeResult.memory != null ? `${judgeResult.memory} MB` : "—"}</span>
                    </div>
                    <div className="sc-metric">
                      <span className="sc-metric-label">Language</span>
                      <span className="sc-metric-value">{judgeResult.language || language}</span>
                    </div>
                    <div className="sc-metric">
                      <span className="sc-metric-label">Execution Time</span>
                      <span className="sc-metric-value">{judgeResult.runtime != null ? `${judgeResult.runtime} s` : "—"}</span>
                    </div>
                    {judgeResult.xpAwarded > 0 && (
                      <div className="sc-metric sc-metric-xp">
                        <span className="sc-metric-label">XP Earned</span>
                        <span className="sc-metric-value">+{judgeResult.xpAwarded}</span>
                      </div>
                    )}
                  </div>
                  {judgeResult.message && (
                    <div className="sc-message">{judgeResult.message}</div>
                  )}
                  {(judgeResult.testResults || []).length > 0 && (
                    <div className="sc-details-toggle">
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost sc-toggle-btn"
                        onClick={() => setShowTestDetails((prev) => !prev)}
                      >
                        {showTestDetails ? "▲ Hide" : "▼ View"} Detailed Test Results
                      </button>
                      {showTestDetails && (
                        <div className="sc-details-table-wrap">
                          <table className="sc-details-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Verdict</th>
                                <th>Time</th>
                                <th>Memory</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(judgeResult.testResults || []).map((t, i) => (
                                <tr key={i}>
                                  <td>{i + 1}</td>
                                  <td>
                                    <span className={`badge ${t.passed ? "bg-success" : "bg-danger"}`}>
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
                      )}
                    </div>
                  )}
                  {judgeResult.newBadges?.length > 0 && (
                    <div className="sc-badges">
                      {judgeResult.newBadges.map((b, i) => (
                        <span key={i} className="badge bg-warning text-dark">{b}</span>
                      ))}
                    </div>
                  )}
                  <div className="sc-actions">
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={dismissResult}>
                      Continue
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate("/submissions")}>
                      View Submission
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        show={showSubmitConfirm}
        title="Submit solution?"
        message={
          problem
            ? `Submit your ${language} solution for "${problem.title}"? It will be judged against all hidden test cases.`
            : "Submit this solution for full judging?"
        }
        confirmLabel={submitting ? "Submitting…" : "Submit"}
        cancelLabel="Cancel"
        confirmVariant="primary"
        onConfirm={submitSolution}
        onCancel={() => {
          if (!submitting) setShowSubmitConfirm(false);
        }}
      />

      <SubmissionResultModal
        show={showResult}
        result={judgeResult}
        onClose={() => setShowResult(false)}
        onViewSubmission={() => navigate("/submissions")}
      />
    </div>
  );
}
