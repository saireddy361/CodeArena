import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
      if (!p) { setLoadError(t("problems.details_not_found", { ns: "problems" })); return; }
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
      const msg = err.response?.data?.message || err.message || t("problems.details_load_failed", { ns: "problems" });
      setLoadError(msg);
      notify.error(msg);
    }
  }, [id, t]);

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
      setOutput(t("problems.editor_output_running", { ns: "problems" }));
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
      const detail = err.response?.data?.message || err.message;
      setOutput(
        detail && !detail.startsWith("Request failed")
          ? detail
          : t("problems.editor_unable_execute", { ns: "problems" })
      );
      setTestResults([]);
      setBottomTab("output");
      scrollToResults();
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [scrollToResults, t]);

  const requestSubmit = useCallback(() => {
    const { problem: p, code: src } = stateRef.current;
    if (!p || submittingRef.current || runningRef.current) return;
    if (!src?.trim()) {
      notify.error(t("problems.submit_write_code", { ns: "problems" }));
      return;
    }
    setShowSubmitConfirm(true);
  }, [t]);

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
        notify.success(t("problems.xp_earned_toast", { ns: "problems", earned: data.xpAwarded, total: data.totalScore }));
      }
      if (data?.newBadges?.length) {
        data.newBadges.forEach((b) => notify.success(t("problems.badge_unlocked", { ns: "problems", badge: b })));
      }

      loadProblem();
    } catch (err) {
      console.log(err);
      notify.error(t("problems.submit_failed", { ns: "problems" }));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [loadProblem, t]);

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
      } catch { /* best-effort */ }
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
        // ignore Enter from plain textareas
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
      } catch { /* best-effort */ }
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
      } catch { /* best-effort */ }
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
        notify.success(t("problems.hint_unlocked", { ns: "problems", n: data.hintNumber }));
      } else {
        notify.info(t("problems.hints_no_more", { ns: "problems" }));
      }
      await loadProblem();
    } catch (err) {
      console.log(err);
      notify.error(t("problems.hints_unlock_failed", { ns: "problems" }));
    } finally {
      setUnlockingHint(false);
    }
  };

  if (!problem && !loadError)
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh", background: "var(--bg)" }}
      >
        <div className="spinner spinner-primary" role="status"></div>
      </div>
    );

  if (loadError)
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh", background: "var(--bg)", flexDirection: "column", gap: "var(--space-4)" }}
      >
        <div style={{ fontSize: "2.5rem" }}>⚠️</div>
        <h3 style={{ color: "var(--heading)", margin: 0 }}>{t("problems.details_unable_load", { ns: "problems" })}</h3>
        <p style={{ color: "var(--text-muted)", maxWidth: 400, textAlign: "center" }}>{loadError}</p>
        <div className="d-flex gap-2">
          <button className="btn btn-primary" onClick={() => { setLoadError(null); loadProblem({ resetCode: true }); }}>
            {t("problems.details_retry", { ns: "problems" })}
          </button>
          <button className="btn btn-outline-secondary" onClick={() => navigate("/problems")}>
            {t("problems.details_back_to_problems", { ns: "problems" })}
          </button>
        </div>
      </div>
    );

  const diffClass =
    problem.difficulty === "EASY"
      ? "badge badge-easy"
      : problem.difficulty === "MEDIUM"
      ? "badge badge-medium"
      : "badge badge-hard";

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
            {t("problems.details_back", { ns: "problems" })}
          </button>
          <h3>{problem.title}</h3>
          <span className={diffClass}>{problem.difficulty}</span>
          {problem.points != null && (
            <span className="badge badge-primary">{problem.points} {t("problems.xp")}</span>
          )}
          {problem.solved && <span className="badge badge-success">{t("problems.solved")}</span>}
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
                {t("problems.details_description", { ns: "problems" })}
              </button>
              <button
                className={`btn btn-sm ${activeTab === "hints" ? "active-tab" : ""}`}
                onClick={() => setActiveTab("hints")}
              >
                {t("problems.details_hints", { ns: "problems", unlocked: hintsUnlocked, available: hintsAvailable })}
              </button>
              <button
                className={`btn btn-sm ${activeTab === "editorial" ? "active-tab" : ""}`}
                onClick={() => setActiveTab("editorial")}
              >
                {t("problems.editorial")}
              </button>
            </div>

            {activeTab === "description" && (
              <>
                <h5>{t("problems.details_description", { ns: "problems" })}</h5>
                <MarkdownContent content={problem.description} />
                <hr />
                <h5>{t("problems.details_input_format", { ns: "problems" })}</h5>
                <MarkdownContent content={problem.inputFormat} />
                <hr />
                <h5>{t("problems.details_output_format", { ns: "problems" })}</h5>
                <MarkdownContent content={problem.outputFormat} />
                <hr />
                <h5>{t("problems.details_constraints", { ns: "problems" })}</h5>
                <div className="problem-constraints">
                  <MarkdownContent content={problem.constraints || "—"} />
                </div>
                <h5>{t("problems.details_sample_input", { ns: "problems" })}</h5>
                <div className="problem-code-block">
                  <pre className="mb-0">{problem.sampleInput}</pre>
                </div>
                <h5>{t("problems.details_sample_output", { ns: "problems" })}</h5>
                <div className="problem-code-block">
                  <pre className="mb-0">{problem.sampleOutput}</pre>
                </div>
              </>
            )}

            {activeTab === "hints" && (
              <div>
                <p className="text-muted">
                  {t("problems.details_hints_intro", { ns: "problems" })}
                </p>
                {unlockedHints.length === 0 && (
                  <p className="text-secondary">{t("problems.details_hints_none", { ns: "problems" })}</p>
                )}
                {unlockedHints.map((h) => (
                  <div key={h.n} className="hint-card mb-3">
                    <h6>{t("problems.details_hint_n", { ns: "problems", n: h.n })}</h6>
                    <MarkdownContent content={h.text} />
                  </div>
                ))}
                {canUnlockMore ? (
                  <button
                    className="btn btn-warning btn-sm"
                    onClick={unlockHint}
                    disabled={unlockingHint}
                  >
                    {unlockingHint ? t("problems.details_unlocking", { ns: "problems" }) : t("problems.details_unlock_hint_n", { ns: "problems", n: hintsUnlocked + 1 })}
                  </button>
                ) : hintsAvailable === 0 ? (
                  <p className="text-muted">{t("problems.details_hints_unavailable", { ns: "problems" })}</p>
                ) : (
                  <p className="text-success">{t("problems.details_hints_all", { ns: "problems" })}</p>
                )}
              </div>
            )}

            {activeTab === "editorial" && (
              <div>
                {problem.editorialUnlocked ? (
                  <>
                    <h5>{t("problems.details_explanation", { ns: "problems" })}</h5>
                    <MarkdownContent content={problem.editorialExplanation || "—"} />
                    <hr />
                    <h5>{t("problems.details_algorithm", { ns: "problems" })}</h5>
                    <MarkdownContent content={problem.editorialAlgorithm || "—"} />
                    <hr />
                    <h5>{t("problems.details_complexity", { ns: "problems" })}</h5>
                    <MarkdownContent content={problem.editorialComplexity || "—"} />
                    <hr />
                    <h5>{t("problems.details_reference_solution", { ns: "problems" })}</h5>
                    <div className="problem-code-block">
                      <pre className="mb-0">
                        {problem.editorialSolution || "—"}
                      </pre>
                    </div>
                  </>
                ) : (
                  <div className="editorial-locked">
                    <h5>{t("problems.details_editorial_locked", { ns: "problems" })}</h5>
                    <p className="text-muted">
                      {t("problems.details_editorial_unlock_before", { ns: "problems" })}{" "}
                      <strong>
                        {problem.editorialFailThreshold ?? 3}
                      </strong>{" "}
                      {t("problems.details_editorial_unlock_after", { ns: "problems" })}
                    </p>
                    <p>
                      {t("problems.details_failed_attempts_so_far", { ns: "problems" })}{" "}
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
          aria-label={t("problems.details_split_aria", { ns: "problems" })}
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
            } catch { /* best-effort */ }
            layoutEditor();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setLeftPct((p) => {
                const next = Math.max(LEFT_MIN_PCT, p - 2);
                try {
                  localStorage.setItem(SPLIT_H_KEY, String(next));
                } catch { /* best-effort */ }
                return next;
              });
              layoutEditor();
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setLeftPct((p) => {
                const next = Math.min(LEFT_MAX_PCT, p + 2);
                try {
                  localStorage.setItem(SPLIT_H_KEY, String(next));
                } catch { /* best-effort */ }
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
              {t("problems.editor_reset_code", { ns: "problems" })}
            </button>
            <button
              className="btn btn-sm btn-outline-secondary"
              type="button"
              onClick={toggleBottomPanel}
                title={bottomCollapsed ? t("problems.editor_show_panel", { ns: "problems" }) : t("problems.editor_hide_panel", { ns: "problems" })}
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
              {running ? t("problems.editor_running", { ns: "problems" }) : t("problems.editor_run", { ns: "problems" })}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-success"
              onClick={requestSubmit}
              disabled={running || submitting}
              style={{ minWidth: 90 }}
            >
              {submitting ? t("problems.editor_submitting", { ns: "problems" }) : t("problems.editor_submit", { ns: "problems" })}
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
              {showCustomInput ? t("problems.editor_hide_custom_input", { ns: "problems" }) : t("problems.editor_show_custom_input", { ns: "problems" })}
            </button>
            {showCustomInput && (
              <textarea
                className="form-control mt-2"
                rows={3}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                style={{
                  background: "var(--editor-chrome)",
                  color: "var(--editor-text)",
                  boxShadow: "none",
                  border: "1px solid var(--editor-border)",
                }}
              />
            )}
          </div>

          <div
            className={`problem-splitter-v ${bottomCollapsed ? "is-collapsed" : ""}`}
            role="separator"
            aria-orientation="horizontal"
            aria-label={t("problems.editor_split_aria", { ns: "problems" })}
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
              } catch { /* best-effort */ }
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
                {t("problems.test_cases")}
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
                {t("problems.editor_output_tab", { ns: "problems" })}
              </button>
              <button
                type="button"
                className={`btn ${bottomTab === "console" ? "active-tab" : ""}`}
                onClick={() => { setBottomCollapsed(false); setBottomTab("console"); }}
              >
                {t("problems.editor_console", { ns: "problems" })}
              </button>
              <button
                type="button"
                className={`btn ${bottomTab === "submission" ? "active-tab" : ""}`}
                onClick={() => { setBottomCollapsed(false); setBottomTab("submission"); }}
                disabled={!judgeResult}
              >
                {t("problems.editor_result", { ns: "problems" })}
                {judgeResult && (
                  <span className={`tab-badge ${judgeResult.status === "ACCEPTED" ? "tab-badge-pass" : "tab-badge-fail"}`}>
                    {judgeResult.status === "ACCEPTED" ? t("problems.editor_pass", { ns: "problems" }) : t("problems.editor_fail", { ns: "problems" })}
                  </span>
                )}
              </button>
              <div style={{ flex: 1 }} />
              <button
                type="button"
                className="btn btn-sm btn-ghost problem-collapse-btn"
                onClick={toggleBottomPanel}
              title={bottomCollapsed ? t("problems.editor_show_panel", { ns: "problems" }) : t("problems.editor_hide_panel", { ns: "problems" })}
              >
                {bottomCollapsed ? "▲" : "▼"}
              </button>
            </div>

            <div className="problem-panel">
              {bottomTab === "tests" && (
                <div>
                  <h6 className="mb-2" style={{ color: "var(--heading)" }}>
                    {t("problems.editor_visible_test_cases", { ns: "problems" })}
                  </h6>
                  <div className="mt-2">
                    {testResults.length > 0 ? (
                      testResults.map((test, index) => (
                        <TestCaseCard
                          key={index}
                          title={t("problems.editor_sample_n", { ns: "problems", n: index + 1 })}
                          input={test.input}
                          expected={test.expectedOutput}
                          output={test.actualOutput}
                          passed={test.passed}
                        />
                      ))
                    ) : (
                      <div className="problem-panel-hint">
                        {t("problems.editor_run_to_see", { ns: "problems" })}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {bottomTab === "output" && (
                <pre className="problem-panel-output">
                  {output || t("problems.editor_no_output", { ns: "problems" })}
                </pre>
              )}
              {bottomTab === "console" && (
                <pre className="problem-panel-output">
                  {t("problems.editor_status_label", { ns: "problems" })} {running ? t("problems.editor_running", { ns: "problems" }) : t("problems.editor_ready", { ns: "problems" })}
                  {"\n"}{t("problems.editor_language_label", { ns: "problems" })} {language}
                  {"\n"}{t("problems.editor_press_run", { ns: "problems" })}
                </pre>
              )}
              {bottomTab === "submission" && judgeResult && (
                <div className="submission-compact">
                  <div className={`submission-compact-header ${judgeResult.status === "ACCEPTED" ? "sc-accepted" : "sc-rejected"}`}>
                    <div className="sc-left">
                      <div className="sc-status">
                        {judgeResult.status === "ACCEPTED" ? "✓" : "✗"} {judgeResult.status === "ACCEPTED" ? t("problems.editor_accepted", { ns: "problems" }) : t("problems.editor_failed", { ns: "problems" })}
                      </div>
                      <div className="sc-passed">
                        {t("problems.editor_tests_passed", { ns: "problems", passed: judgeResult.passed ?? 0, total: judgeResult.total ?? 0 })}
                      </div>
                    </div>
                    {judgeResult.status === "ACCEPTED" && (
                      <div className="sc-badge sc-badge-pass">{t("problems.editor_accepted", { ns: "problems" })}</div>
                    )}
                  </div>
                  <div className="sc-metrics">
                    <div className="sc-metric">
                      <span className="sc-metric-label">{t("problems.editor_runtime", { ns: "problems" })}</span>
                      <span className="sc-metric-value">{judgeResult.runtime != null ? `${judgeResult.runtime} s` : "—"}</span>
                    </div>
                    <div className="sc-metric">
                      <span className="sc-metric-label">{t("problems.editor_memory", { ns: "problems" })}</span>
                      <span className="sc-metric-value">{judgeResult.memory != null ? `${judgeResult.memory} MB` : "—"}</span>
                    </div>
                    <div className="sc-metric">
                      <span className="sc-metric-label">{t("problems.editor_language", { ns: "problems" })}</span>
                      <span className="sc-metric-value">{judgeResult.language || language}</span>
                    </div>
                    <div className="sc-metric">
                      <span className="sc-metric-label">{t("problems.editor_execution_time", { ns: "problems" })}</span>
                      <span className="sc-metric-value">{judgeResult.runtime != null ? `${judgeResult.runtime} s` : "—"}</span>
                    </div>
                    {judgeResult.xpAwarded > 0 && (
                      <div className="sc-metric sc-metric-xp">
                        <span className="sc-metric-label">{t("problems.editor_xp_earned", { ns: "problems" })}</span>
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
                        {showTestDetails ? t("problems.editor_hide_details", { ns: "problems" }) : t("problems.editor_view_details", { ns: "problems" })} {t("problems.editor_detailed_test_results", { ns: "problems" })}
                      </button>
                      {showTestDetails && (
                        <div className="sc-details-table-wrap">
                          <table className="sc-details-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>{t("problems.editor_verdict", { ns: "problems" })}</th>
                                <th>{t("problems.editor_time", { ns: "problems" })}</th>
                                <th>{t("problems.editor_memory", { ns: "problems" })}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(judgeResult.testResults || []).map((t, i) => (
                                <tr key={i}>
                                  <td>{i + 1}</td>
                                  <td>
                                    <span className={`badge ${t.passed ? "badge-success" : "badge-error"}`}>
                                      {t.verdict || (t.passed ? t("problems.editor_passed_verdict", { ns: "problems" }) : t("problems.editor_failed_verdict", { ns: "problems" }))}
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
                        <span key={i} className="badge badge-warning">{b}</span>
                      ))}
                    </div>
                  )}
                  <div className="sc-actions">
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={dismissResult}>
                      {t("problems.editor_continue", { ns: "problems" })}
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate("/submissions")}>
                      {t("problems.editor_view_submission", { ns: "problems" })}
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
        title={t("problems.submit_title", { ns: "problems" })}
        message={
          problem
            ? t("problems.submit_confirm_msg", { ns: "problems", language, title: problem.title })
            : t("problems.submit_confirm_fallback", { ns: "problems" })
        }
        confirmLabel={submitting ? t("problems.editor_submitting", { ns: "problems" }) : t("problems.submit")}
        cancelLabel={t("problems.details_cancel", { ns: "problems" })}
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
