import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Editor from "@monaco-editor/react";
import api from "../../api/axios";
import {
  guestAssessments,
  getAssessmentSession,
  setAssessmentSession,
} from "../../api/assessmentApi";
import MarkdownContent from "../../components/MarkdownContent";
import { notify } from "../../utils/notify";
import ConfirmModal from "../../components/ConfirmModal";
import "../../styles/assessment.css";
import "../../styles/problem.css";

const MONACO = {
  Java: "java",
  "Java 17": "java",
  Python: "python",
  "C++": "cpp",
  C: "c",
  JavaScript: "javascript",
  TypeScript: "typescript",
  "C#": "csharp",
  Go: "go",
  Ruby: "ruby",
  PHP: "php",
};

const DEFAULTS = {
  Java: `public class Main {\n  public static void main(String[] args) {\n  }\n}\n`,
  "Java 17": `public class Main {\n  public static void main(String[] args) {\n  }\n}\n`,
  Python: `def main():\n    pass\n\nif __name__ == "__main__":\n    main()\n`,
  "C++": `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n  return 0;\n}\n`,
  C: `#include <stdio.h>\nint main() {\n  return 0;\n}\n`,
  JavaScript: `// write solution\n`,
};

function formatTime(sec) {
  if (sec == null || sec < 0) return "--:--";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function AssessmentArena() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [detail, setDetail] = useState(null);
  const [activePid, setActivePid] = useState(null);
  const [language, setLanguage] = useState("Python");
  const [codes, setCodes] = useState({});
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const [warn, setWarn] = useState(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [violationCount, setViolationCount] = useState(0);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const endedRef = useRef(false);

  const theme =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "vs-dark"
      : "vs-light";

  const load = useCallback(async () => {
    if (!getAssessmentSession()) {
      navigate("/assessments/join", { replace: true });
      return;
    }
    const res = await guestAssessments.detail();
    const data = res.data?.data;
    setDetail(data);
    const me = data?.me;
    if (me?.remainingSeconds != null) setRemaining(me.remainingSeconds);
    setViolationCount(me?.violationCount ?? 0);

    if (me?.finished || me?.status === "SUBMITTED" || me?.status === "DISQUALIFIED") {
      navigate("/assessments/results", { replace: true });
      return;
    }
    if (me?.status === "WAITING" || me?.status === "REGISTERED") {
      navigate("/assessments/waiting", { replace: true });
      return;
    }

    const problems = data?.problems || [];
    if (problems.length && activePid == null) {
      setActivePid(problems[0].problemId);
    }
    setCodes((prev) => {
      const next = { ...prev };
      problems.forEach((p) => {
        if (!next[p.problemId]) {
          next[p.problemId] = {
            Python: p.starterCodePython || DEFAULTS.Python,
            Java: p.starterCodeJava || DEFAULTS.Java,
            "Java 17": p.starterCodeJava || DEFAULTS["Java 17"],
            "C++": p.starterCodeCpp || DEFAULTS["C++"],
            C: p.starterCodeC || DEFAULTS.C,
            JavaScript: p.starterCodeJavascript || DEFAULTS.JavaScript,
          };
        }
      });
      return next;
    });

    const langs = data?.info?.allowedLanguages || [];
    if (langs.length && !langs.includes(language)) {
      setLanguage(langs[0]);
    }
  }, [navigate, activePid, language]);

  useEffect(() => {
    load().catch((e) => {
      notify.error(e.response?.data?.message || t("assessments:session_invalid"));
      setAssessmentSession(null);
      navigate("/assessments/join", { replace: true });
    });
  }, [load, navigate]);

  useEffect(() => {
    const tick = setInterval(() => {
      setRemaining((r) => (r == null ? r : Math.max(0, r - 1)));
    }, 1000);
    const sync = setInterval(() => load().catch(() => {}), 15000);
    return () => {
      clearInterval(tick);
      clearInterval(sync);
    };
  }, [load]);

  useEffect(() => {
    if (remaining === 0 && !endedRef.current) {
      endedRef.current = true;
      guestAssessments.finish().finally(() => {
        notify.success(t("assessments:arena_time_up"));
        navigate("/assessments/results", { replace: true });
      });
    }
  }, [remaining, navigate, t]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Anti-cheat
  useEffect(() => {
    const info = detail?.info;
    if (!info || !detail?.me || detail.me.finished) return undefined;
    if (!info.antiCheatEnabled) return undefined;

    if (info.fullscreenRequired) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }

    const restoreFullscreen = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }
    };

    const report = async (type, details) => {
      if (endedRef.current) return;
      try {
        const res = await guestAssessments.violation({
          violationType: type,
          details,
        });
        const d = res.data?.data;
        setViolationCount(d?.violationCount ?? 0);
        if (d?.autoSubmitted) {
          endedRef.current = true;
          setWarn(null);
          notify.error(t("assessments:arena_disqualified_autosubmit"));
          navigate("/assessments/results", { replace: true });
        } else {
          setWarn(
            d?.message ||
              t("assessments:arena_warn_left")
          );
          restoreFullscreen();
        }
      } catch {
        /* ignore */
      }
    };

    const onBlur = () => report("WINDOW_BLUR", "Window blur");
    const onVis = () => {
      if (document.hidden) report("TAB_SWITCH", "Tab hidden");
    };
    const onFs = () => {
      if (!document.fullscreenElement) report("EXIT_FULLSCREEN", "Left fullscreen");
    };
    const onCopy = (e) => {
      e.preventDefault();
      report("COPY", "Copy blocked");
    };
    const onPaste = (e) => {
      e.preventDefault();
      report("PASTE", "Paste blocked");
    };
    const onContext = (e) => {
      e.preventDefault();
      report("RIGHT_CLICK", "Context menu blocked");
    };
    const onKey = (e) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) ||
        (e.ctrlKey && e.key.toUpperCase() === "U")
      ) {
        e.preventDefault();
        report("DEVTOOLS", "Developer tools shortcut");
      }
    };

    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContext);
    document.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContext);
      document.removeEventListener("keydown", onKey);
    };
  }, [detail, navigate, t]);

  const problem = useMemo(
    () => (detail?.problems || []).find((p) => p.problemId === activePid),
    [detail, activePid]
  );

  const diffLabel = (d) =>
    ({ EASY: t("problems.easy"), MEDIUM: t("problems.medium"), HARD: t("problems.hard") }[d] || d);

  const code =
    codes[activePid]?.[language] ?? DEFAULTS[language] ?? "";

  const setCode = (v) => {
    setCodes((c) => ({
      ...c,
      [activePid]: { ...(c[activePid] || {}), [language]: v },
    }));
  };

  const langs = detail?.info?.allowedLanguages?.length
    ? detail.info.allowedLanguages
    : ["Python", "Java", "C++", "C", "JavaScript"];

  const run = async () => {
    if (!problem) return;
    try {
      setRunning(true);
      setOutput(t("assessments:arena_running_sample"));
      const lang = language === "Java 17" ? "Java" : language;
      const res = await api.post("/code/run", {
        language: lang,
        sourceCode: code,
        stdin: problem.sampleInput || "",
      });
      const d = res.data || {};
      const err = (d.error || "").trim();
      const out = (d.output || "").trim();
      setOutput(
        err ? err + (out ? `\n${out}` : "") : out || t("assessments:arena_no_output")
      );
    } catch (e) {
      setOutput(e.response?.data?.message || t("assessments:arena_run_failed"));
    } finally {
      setRunning(false);
    }
  };

  const submit = async () => {
    if (!problem) return;
    try {
      setSubmitting(true);
      const lang = language === "Java 17" ? "Java" : language;
      const res = await guestAssessments.submit({
        problemId: problem.problemId,
        language: lang,
        sourceCode: code,
      });
      const d = res.data?.data;
      setOutput(
        t("assessments:arena_submit_result", {
          status: d?.status ?? "",
          passed: d?.passed,
          total: d?.total,
          passPercent: d?.passPercent ?? "—",
          message: d?.message || "",
          pointsLine: d?.pointsAwarded
            ? t("assessments:arena_points_line", { points: d.pointsAwarded })
            : "",
          totalScore: d?.totalScore ?? "—",
        })
      );
      if (d?.status === "ACCEPTED") notify.success(t("assessments:arena_accepted"));
      else notify.error(d?.status || t("assessments:arena_not_accepted"));
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:arena_submit_failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const finishAssessment = async () => {
    try {
      await guestAssessments.finish();
      navigate("/assessments/results", { replace: true });
    } catch (e) {
      notify.error(e.response?.data?.message || t("assessments:arena_submit_failed"));
    } finally {
      setShowFinishModal(false);
    }
  };

  if (!detail?.info) {
    return (
      <div className="asmt-arena">
        <div className="asmt-arena-top">
          <h1>{t("assessment_page.loading_arena")}</h1>
        </div>
      </div>
    );
  }

  const me = detail.me;
  const remainingQ =
    (detail.problems || []).length -
    (detail.problems || []).filter((p) => p.solved).length;

  return (
    <div className="asmt-arena">
      <div className="asmt-arena-top">
        <div style={{ minWidth: 0 }}>
          <h1>{detail.info.name}</h1>
          <span className="text-muted" style={{ fontSize: 12, fontWeight: 600 }}>
            {me?.fullName} · {t("assessments:arena_score", { score: me?.score ?? 0 })} ·{" "}
            {t("assessments:arena_solved", { count: me?.solvedCount ?? 0 })} ·{" "}
            {t("assessments:arena_remaining_q", { count: remainingQ })}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className={`asmt-net ${online ? "" : "offline"}`}>
            {online ? t("assessments:online_status") : t("assessments:offline_status")}
          </span>
          <span className="asmt-violation-badge">
            {t("assessments:violations_count", {
              count: violationCount || me?.violationCount || 0,
            })}
          </span>
          <div
            className={`asmt-timer ${
              remaining != null && remaining < 60 ? "warn" : ""
            }`}
          >
            ⏱ {formatTime(remaining)}
          </div>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => setShowFinishModal(true)}
          >
            {t("assessments:finish")}
          </button>
        </div>
      </div>

      <div className="asmt-arena-body">
        <aside className="asmt-problem-nav">
          {(detail.problems || []).map((p, i) => (
            <button
              key={p.problemId}
              type="button"
              className={activePid === p.problemId ? "active" : ""}
              onClick={() => setActivePid(p.problemId)}
            >
              <strong>
                {i + 1}. {p.title}
              </strong>
              <span>
                {p.points} pts · {diffLabel(p.difficulty)}
                {p.solved ? " · ✓" : ""}
              </span>
            </button>
          ))}
        </aside>

        <section className="asmt-problem-pane">
          {problem ? (
            <>
              <h2>{problem.title}</h2>
              <MarkdownContent content={problem.description || ""} />
              {problem.inputFormat && (
                <>
                  <h3>{t("assessment_page.input")}</h3>
                  <MarkdownContent content={problem.inputFormat} />
                </>
              )}
              {problem.outputFormat && (
                <>
                  <h3>{t("assessment_page.output")}</h3>
                  <MarkdownContent content={problem.outputFormat} />
                </>
              )}
              {problem.constraints && (
                <>
                  <h3>{t("assessment_page.constraints")}</h3>
                  <MarkdownContent content={problem.constraints} />
                </>
              )}
              {problem.sampleInput != null && (
                <>
                  <h3>{t("assessment_page.sample_input")}</h3>
                  <pre>{problem.sampleInput}</pre>
                  <h3>{t("assessment_page.sample_output")}</h3>
                  <pre>{problem.sampleOutput}</pre>
                </>
              )}
            </>
          ) : (
            <p className="text-muted">{t("assessment_page.select_problem")}</p>
          )}
        </section>

        <section className="asmt-editor-pane">
          <div className="asmt-editor-toolbar">
            <select
              className="form-select"
              style={{ width: "auto", minWidth: 140 }}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {langs.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={run}
              disabled={running || submitting}
            >
              {running ? t("sandbox.running") : t("problems.run")}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={submit}
              disabled={running || submitting}
            >
              {submitting ? t("assessments:submitting") : t("problems.submit")}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() =>
                document.documentElement.requestFullscreen?.().catch(() => {})
              }
            >
              {t("assessments:fullscreen")}
            </button>
          </div>
          <div className="asmt-editor-main">
            <Editor
              height="100%"
              language={MONACO[language] || "plaintext"}
              theme={theme}
              value={code}
              onChange={(v) => setCode(v ?? "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: "on",
                automaticLayout: true,
                scrollBeyondLastLine: false,
                fixedOverflowWidgets: true,
              }}
            />
          </div>
          <div className="asmt-console">
            <div
              style={{
                padding: "6px 12px",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: "var(--muted)",
                borderBottom: "1px solid var(--border)",
                flexShrink: 0,
              }}
            >
              {t("assessments:console_output")}
            </div>
            <pre>{output || t("assessments:console_empty")}</pre>
          </div>
        </section>
      </div>

      {warn && (
        <div className="asmt-warn-modal" role="alertdialog">
          <div className="box">
            <h3>{t("assessment_page.warning")}</h3>
            <p>{warn}</p>
            <p>
              <strong>
                {t("assessments:violation_count", {
                  count: violationCount,
                })}
              </strong>
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setWarn(null);
                restoreFullscreen();
              }}
            >
              {t("assessments:i_understand")}
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
      show={showFinishModal}
      title={t("assessments:finish_modal_title")}
      message={t("assessments:finish_modal_message")}
      confirmLabel={t("assessments:finish_modal_confirm")}
      confirmVariant="primary"
      onConfirm={finishAssessment}
      onCancel={() => setShowFinishModal(false)}
      />
    </div>
  );
}
