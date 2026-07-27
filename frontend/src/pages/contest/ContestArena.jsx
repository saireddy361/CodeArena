import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import MarkdownContent from "../../components/MarkdownContent";
import ConfirmModal from "../../components/ConfirmModal";
import "../../styles/contest.css";

const MONACO = {
  Java: "java",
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

export default function ContestArena() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [activePid, setActivePid] = useState(null);
  const [language, setLanguage] = useState("Python");
  const [codes, setCodes] = useState({});
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const [warn, setWarn] = useState(null);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const violationsRef = useRef(0);
  const endedRef = useRef(false);

  const theme =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "vs-dark"
      : "vs-light";

  const load = useCallback(async () => {
    const res = await api.get(`/rooms/${id}`);
    const data = res.data?.data;
    setDetail(data);
    if (data?.room?.remainingSeconds != null) {
      setRemaining(data.room.remainingSeconds);
    }
    if (data?.room?.status === "COMPLETED") {
      navigate(`/contests/${id}/results`, { replace: true });
      return;
    }
    if (data?.room?.status !== "RUNNING") {
      navigate(`/contests/${id}`, { replace: true });
      return;
    }
    if (!data?.room?.isParticipant) {
      notify.error("Join the contest first");
      navigate(`/contests/${id}`);
      return;
    }
    if (data?.me?.finished) {
      notify.success("You have finished this contest");
      navigate(`/contests/${id}/results`);
      return;
    }
    const problems = data.problems || [];
    if (problems.length && activePid == null) {
      setActivePid(problems[0].problemId);
    }
    // seed codes
    setCodes((prev) => {
      const next = { ...prev };
      problems.forEach((p) => {
        if (!next[p.problemId]) {
          next[p.problemId] = {
            Python: p.starterCodePython || DEFAULTS.Python,
            Java: p.starterCodeJava || DEFAULTS.Java,
            "C++": p.starterCodeCpp || DEFAULTS["C++"],
            C: p.starterCodeC || DEFAULTS.C,
            JavaScript: p.starterCodeJavascript || DEFAULTS.JavaScript,
          };
        }
      });
      return next;
    });
  }, [id, navigate, activePid]);

  useEffect(() => {
    load().catch((e) => {
      notify.error(e.response?.data?.message || "Failed to load contest");
      navigate("/contests");
    });
  }, [load, navigate]);

  // Local countdown synced from server periodically
  useEffect(() => {
    const tick = setInterval(() => {
      setRemaining((r) => (r == null ? r : Math.max(0, r - 1)));
    }, 1000);
    const sync = setInterval(() => {
      load().catch(() => {});
    }, 15000);
    return () => {
      clearInterval(tick);
      clearInterval(sync);
    };
  }, [load]);

  useEffect(() => {
    if (remaining === 0 && !endedRef.current) {
      endedRef.current = true;
      api.post(`/rooms/${id}/finish`).finally(() => {
        notify.success("Time is up — contest submitted");
        navigate(`/contests/${id}/results`);
      });
    }
  }, [remaining, id, navigate]);

  // Fullscreen + anti-cheat
  useEffect(() => {
    const room = detail?.room;
    if (!room || room.status !== "RUNNING") return undefined;

    if (room.fullscreenMode) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }

    const report = async (type, detailText) => {
      if (!room.antiCheatEnabled || endedRef.current) return;
      try {
        const res = await api.post(`/rooms/${id}/violations`, {
          type,
          detail: detailText,
        });
        const data = res.data?.data;
        violationsRef.current = data?.violationCount ?? violationsRef.current + 1;
        if (data?.autoSubmitted) {
          endedRef.current = true;
          setWarn(null);
          notify.error("Anti-cheat: contest auto-submitted");
          navigate(`/contests/${id}/results`);
        } else {
          setWarn(
            data?.message ||
              "Warning! You left the contest window. One more violation will auto-submit."
          );
        }
      } catch {
        /* ignore */
      }
    };

    const onBlur = () => report("BLUR", "Window blur");
    const onVis = () => {
      if (document.hidden) report("TAB_SWITCH", "Tab hidden");
    };
    const onFs = () => {
      if (!document.fullscreenElement) report("EXIT_FULLSCREEN", "Left fullscreen");
    };
    const onCopy = (e) => {
      if (room.antiCheatEnabled) {
        e.preventDefault();
        report("COPY", "Copy blocked");
      }
    };
    const onPaste = (e) => {
      if (room.antiCheatEnabled) {
        e.preventDefault();
        report("PASTE", "Paste blocked");
      }
    };

    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);

    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
    };
  }, [detail, id, navigate]);

  const problem = useMemo(
    () => (detail?.problems || []).find((p) => p.problemId === activePid),
    [detail, activePid]
  );

  const code =
    codes[activePid]?.[language] ??
    DEFAULTS[language] ??
    "";

  const setCode = (v) => {
    setCodes((c) => ({
      ...c,
      [activePid]: { ...(c[activePid] || {}), [language]: v },
    }));
  };

  const langs = (detail?.room?.allowedLanguages || "Python,Java,C++,C,JavaScript")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const run = async () => {
    if (!problem) return;
    try {
      setRunning(true);
      setOutput("Running sample…");
      const res = await api.post("/code/run", {
        language,
        sourceCode: code,
        stdin: problem.sampleInput || "",
      });
      const d = res.data || {};
      const err = (d.error || "").trim();
      const out = (d.output || "").trim();
      setOutput(err ? err + (out ? `\n${out}` : "") : out || "(no output)");
    } catch (e) {
      setOutput(e.response?.data?.message || "Run failed");
    } finally {
      setRunning(false);
    }
  };

  const submit = async () => {
    if (!problem) return;
    try {
      setSubmitting(true);
      const res = await api.post(`/rooms/${id}/submit`, {
        problemId: problem.problemId,
        language,
        sourceCode: code,
      });
      const d = res.data?.data;
      setOutput(
        `${d?.status}\nPassed ${d?.passed}/${d?.total}\n${d?.message || ""}${
          d?.pointsAwarded ? `\n+${d.pointsAwarded} points` : ""
        }`
      );
      if (d?.status === "ACCEPTED") notify.success("Accepted!");
      else notify.error(d?.status || "Not accepted");
      load();
    } catch (e) {
      notify.error(e.response?.data?.message || "Submit failed");
    } finally {
      setSubmitting(false);
    }
  };

  const finishContest = async () => {
    try {
      await api.post(`/rooms/${id}/finish`);
      navigate(`/contests/${id}/results`);
    } catch (e) {
      notify.error(e.response?.data?.message || "Finish failed");
    } finally {
      setShowFinishModal(false);
    }
  };

  if (!detail?.room) {
    return (
      <div className="contest-arena">
        <div className="contest-arena-top">
          <h1>Loading arena…</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="contest-arena">
      <div className="contest-arena-top">
        <div style={{ minWidth: 0 }}>
          <h1>{detail.room.name}</h1>
          <span className="text-muted" style={{ fontSize: 12, fontWeight: 600 }}>
            Score {detail.me?.score ?? 0} · Solved {detail.me?.solvedCount ?? 0}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className={`contest-timer ${remaining != null && remaining < 60 ? "warn" : ""}`}>
            ⏱ {formatTime(remaining)}
          </div>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate(`/contests/${id}/leaderboard`)}
          >
            Board
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => setShowFinishModal(true)}
          >
            Finish
          </button>
        </div>
      </div>

      <div className="contest-arena-body">
        <aside className="contest-problem-list">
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
                {p.points} pts · {p.difficulty}
                {p.solvedByMe ? " · ✓" : ""}
              </span>
            </button>
          ))}
        </aside>

        <section className="contest-desc">
          {problem ? (
            <>
              <h2>{problem.title}</h2>
              <div className="contest-meta" style={{ marginBottom: 12 }}>
                <span className="contest-chip">{problem.difficulty}</span>
                <span className="contest-chip">{problem.points} points</span>
              </div>
              <MarkdownContent content={problem.description || ""} />
              {problem.inputFormat && (
                <>
                  <h3 style={{ marginTop: 16, fontSize: "1rem" }}>Input</h3>
                  <pre style={{ whiteSpace: "pre-wrap" }}>{problem.inputFormat}</pre>
                </>
              )}
              {problem.outputFormat && (
                <>
                  <h3 style={{ marginTop: 12, fontSize: "1rem" }}>Output</h3>
                  <pre style={{ whiteSpace: "pre-wrap" }}>{problem.outputFormat}</pre>
                </>
              )}
              {problem.sampleInput != null && (
                <>
                  <h3 style={{ marginTop: 12, fontSize: "1rem" }}>Sample</h3>
                  <pre style={{ whiteSpace: "pre-wrap" }}>
                    Input:{"\n"}
                    {problem.sampleInput}
                    {"\n\n"}Output:{"\n"}
                    {problem.sampleOutput}
                  </pre>
                </>
              )}
            </>
          ) : (
            <p className="text-muted">Select a problem</p>
          )}
        </section>

        <section className="contest-editor-side">
          <div className="contest-editor-toolbar">
            <select
              className="form-control"
              style={{ width: 140 }}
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
              {running ? "Running…" : "Run sample"}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={submit}
              disabled={running || submitting}
            >
              {submitting ? "Submitting…" : "Submit"}
            </button>
          </div>
          <div className="contest-editor-pane">
            <Editor
              height="100%"
              language={MONACO[language] || "plaintext"}
              theme={theme}
              value={code}
              onChange={(v) => setCode(v ?? "")}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                wordWrap: "on",
              }}
            />
          </div>
          <div className="contest-console">
            <div
              style={{
                padding: "6px 12px",
                borderBottom: "1px solid var(--border)",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: "var(--muted)",
              }}
            >
              Console
            </div>
            <pre>{output || "Run sample or submit to see results."}</pre>
          </div>
        </section>
      </div>

      {warn && (
        <div className="contest-warn-modal" role="dialog">
          <div className="contest-warn-box">
            <h2>Warning!</h2>
            <p>{warn}</p>
            <button type="button" className="btn btn-primary" onClick={() => setWarn(null)}>
              I understand
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
        show={showFinishModal}
        title="Finish contest"
        message="Finish and leave this contest? This will submit your final answers."
        confirmLabel="Finish & leave"
        confirmVariant="primary"
        onConfirm={finishContest}
        onCancel={() => setShowFinishModal(false)}
      />
    </div>
  );
}
