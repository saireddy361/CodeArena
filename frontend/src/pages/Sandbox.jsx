import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Editor from "@monaco-editor/react";
import {
  FaClock,
  FaCode,
  FaCompress,
  FaDownload,
  FaExpand,
  FaFileCode,
  FaFolder,
  FaFolderOpen,
  FaMicrochip,
  FaPaperPlane,
  FaPlay,
  FaPlus,
  FaSave,
  FaTerminal,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import ConfirmModal from "../components/ConfirmModal";
import api from "../api/axios";
import { notify } from "../utils/notify";
import "../styles/sandbox.css";

const LANGUAGES = [
  "Java",
  "Python",
  "C++",
  "C",
  "JavaScript",
  "TypeScript",
  "C#",
  "Go",
  "Ruby",
  "PHP",
];

/** Errors that usually mean the program is waiting for / missing stdin */
const NEEDS_INPUT_RE =
  /NoSuchElement|No such element|EOFError|EOF|End of file|end of file|InputMismatch|failed to read|not enough|Scanner|what\(\)|bad optional|std::ios|runtime error/i;

function normalizeNl(s) {
  return (s || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

/**
 * Build a clean interactive session (correct order):
 *   Enter a number:
 *   9
 *   9 is Odd
 *
 * Uses the prompt captured on first run, the values the user typed,
 * and final stdout with the prompt prefix removed (so input is not
 * stuck after the result).
 */
function formatInteractiveSession(prompt, userInput, finalStdout, stderr) {
  const p = normalizeNl(prompt);
  let input = normalizeNl(userInput);
  let out = normalizeNl(finalStdout);
  const err = normalizeNl(stderr).trim();

  if (input && input.length && !input.endsWith("\n")) {
    input += "\n";
  }

  // Remove prompt from the start of final stdout
  let result = out;
  if (p) {
    const candidates = [p, p.replace(/\n+$/, ""), p.replace(/\n+$/, "") + "\n"];
    for (const c of candidates) {
      if (c && result.startsWith(c)) {
        result = result.slice(c.length);
        break;
      }
    }
  }
  result = result.replace(/^\n+/, "");

  let body = "";
  if (p) {
    body += p.endsWith("\n") ? p : `${p}\n`;
  }
  if (input.trim()) {
    body += input;
  }
  if (result) {
    if (body && !body.endsWith("\n")) body += "\n";
    body += result;
  }

  if (err && !NEEDS_INPUT_RE.test(err)) {
    if (body && !body.endsWith("\n")) body += "\n";
    body += err;
  }

  if (body && !body.endsWith("\n")) body += "\n";
  return body;
}

function programNeedsInput(error, statusDescription) {
  const blob = `${error || ""} ${statusDescription || ""}`;
  return NEEDS_INPUT_RE.test(blob);
}

const TEMPLATES = {
  Java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
`,
  Python: `print("Hello, World!")
`,
  "C++": `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}
`,
  C: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}
`,
  JavaScript: `console.log("Hello, World!");
`,
  TypeScript: `const message: string = "Hello, World!";
console.log(message);
`,
  "C#": `using System;

class Program {
    static void Main() {
        Console.WriteLine("Hello, World!");
    }
}
`,
  Go: `package main

import "fmt"

func main() {
    fmt.Println("Hello, World!")
}
`,
  Ruby: `puts "Hello, World!"
`,
  PHP: `<?php
echo "Hello, World!\\n";
`,
};

const MONACO_LANG = {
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

const EXT = {
  Java: ".java",
  Python: ".py",
  "C++": ".cpp",
  C: ".c",
  JavaScript: ".js",
  TypeScript: ".ts",
  "C#": ".cs",
  Go: ".go",
  Ruby: ".rb",
  PHP: ".php",
};

function safeDownloadName(title, language) {
  const base =
    (title || "program")
      .trim()
      .replace(/[^a-zA-Z0-9._\- ]/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 60) || "program";
  return base + (EXT[language] || ".txt");
}

function downloadBlob(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function useAppTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "vs-dark"
      : "vs-light"
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      setTheme(
        root.getAttribute("data-theme") === "dark" ? "vs-dark" : "vs-light"
      );
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  return theme;
}

/**
 * Interactive online compiler (no separate stdin panel):
 * Run → prompt appears in the terminal → type values there → sum shows in same box.
 */
export default function Sandbox() {
  const { t } = useTranslation();
  const monacoTheme = useAppTheme();
  const terminalInputRef = useRef(null);
  const transcriptRef = useRef(null);
  /** Prompt text from first run (empty stdin), used to format the final session */
  const capturedPromptRef = useRef("");

  const [programs, setPrograms] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState(t("problems.sandbox_untitled", { ns: "problems" }));
  const [language, setLanguage] = useState("Python");
  const [code, setCode] = useState(TEMPLATES.Python);
  /** last stdin used for save only */
  const [lastStdin, setLastStdin] = useState("");
  /** typed in the terminal while program waits for input */
  const [terminalInput, setTerminalInput] = useState("");
  /** idle | starting | awaiting-input | finishing */
  const [phase, setPhase] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const [isError, setIsError] = useState(false);
  const [runMeta, setRunMeta] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [maximized, setMaximized] = useState(false);
  /** Saved programs panel — hidden by default */
  const [showSavedPanel, setShowSavedPanel] = useState(false);

  const running = phase === "starting" || phase === "finishing";
  const awaitingInput = phase === "awaiting-input";

  const loadPrograms = useCallback(async () => {
    try {
      setLoadingList(true);
      const res = await api.get("/sandbox");
      setPrograms(res.data?.data || []);
    } catch (err) {
      notify.error(err.response?.data?.message || t("problems.sandbox_load_failed", { ns: "problems" }));
    } finally {
      setLoadingList(false);
    }
  }, [t]);

  // Load list when panel is opened (and after save while open)
  useEffect(() => {
    if (showSavedPanel) {
      loadPrograms();
    }
  }, [showSavedPanel, loadPrograms]);

  useEffect(() => {
    if (maximized) document.body.classList.add("sandbox-maximized");
    else document.body.classList.remove("sandbox-maximized");
    return () => document.body.classList.remove("sandbox-maximized");
  }, [maximized]);

  useEffect(() => {
    if (!maximized) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setMaximized(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized]);

  useEffect(() => {
    if (awaitingInput) {
      setTimeout(() => terminalInputRef.current?.focus(), 40);
    }
  }, [awaitingInput]);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, phase]);

  const dirtyHint = useMemo(() => {
    if (!activeId) return { label: t("problems.sandbox_unsaved_draft", { ns: "problems" }), cls: "is-draft" };
    return { label: t("problems.sandbox_saved_account", { ns: "problems" }), cls: "is-saved" };
  }, [activeId, t]);

  const fileName = useMemo(
    () => safeDownloadName(title || "main", language),
    [title, language]
  );

  const resetIo = () => {
    setLastStdin("");
    setTerminalInput("");
    setPhase("idle");
    setTranscript("");
    setIsError(false);
    setRunMeta(null);
    capturedPromptRef.current = "";
  };

  const newDraft = () => {
    setActiveId(null);
    setTitle(t("problems.sandbox_untitled", { ns: "problems" }));
    setLanguage("Python");
    setCode(TEMPLATES.Python);
    resetIo();
  };

  const openProgram = (p) => {
    setActiveId(p.id);
    setTitle(p.title || t("problems.sandbox_untitled", { ns: "problems" }));
    setLanguage(p.language || "Python");
    setCode(p.sourceCode || "");
    setLastStdin(p.stdin || "");
    setTerminalInput("");
    setPhase("idle");
    setTranscript("");
    setIsError(false);
    setRunMeta(null);
    capturedPromptRef.current = "";
  };

  const onLanguageChange = (next) => {
    const prev = language;
    setLanguage(next);
    if (!code.trim() || code === TEMPLATES[prev]) {
      setCode(TEMPLATES[next] || "");
    }
  };

  const callJudge = async (stdinText) => {
    const res = await api.post("/code/run", {
      language,
      sourceCode: code,
      stdin: stdinText || "",
    });
    return res.data || {};
  };

  /**
   * Finish run with values the user typed in the terminal.
   * Display order: prompt → typed input → program result
   */
  const finishWithInput = useCallback(
    async (userInput) => {
      if (!code.trim() || running) return;
      try {
        setPhase("finishing");
        setIsError(false);
        setRunMeta(null);
        setLastStdin(userInput || "");

        const prompt = capturedPromptRef.current || "";
        const typed = normalizeNl(userInput || "");

        // Optimistic live view: prompt + what they typed
        setTranscript(
          formatInteractiveSession(prompt, typed, "", "") || t("problems.sandbox_running", { ns: "problems" }) + "\n"
        );

        const data = await callJudge(userInput || "");
        const rawOut = data.output != null ? String(data.output) : "";
        const err = (data.error || "").trim();
        const session = formatInteractiveSession(
          prompt,
          typed,
          rawOut,
          err
        );

        setTranscript(session || t("problems.sandbox_no_output", { ns: "problems" }) + "\n");
        setIsError(!!err && !programNeedsInput(err, data.statusDescription));
        setRunMeta({
          time: data.time,
          memory: data.memory,
          status: data.statusDescription || data.status || null,
        });
        setTerminalInput("");
        setPhase("idle");
        capturedPromptRef.current = "";
      } catch (err) {
        setIsError(true);
        setTranscript(
          err.response?.data?.message ||
            err.message ||
            t("problems.sandbox_run_failed_msg", { ns: "problems" })
        );
        notify.error(t("problems.sandbox_run_failed", { ns: "problems" }));
        setPhase("idle");
        capturedPromptRef.current = "";
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [code, language, running, t]
  );

  /**
   * Start program:
   * 1) Run with empty input so prompts print (e.g. "Enter a and b values")
   * 2) If the program needs input → wait in the same terminal
   * 3) User types values → finishWithInput → show sum in same box
   */
  const runCode = useCallback(async () => {
    if (!code.trim()) {
      notify.error(t("problems.sandbox_write_code", { ns: "problems" }));
      return;
    }
    if (running) return;

    // If already waiting for input, Send/Run submits the typed values
    if (phase === "awaiting-input") {
      await finishWithInput(terminalInput);
      return;
    }

    try {
      setPhase("starting");
      setIsError(false);
      setRunMeta(null);
      setTerminalInput("");
      setTranscript(t("problems.sandbox_running", { ns: "problems" }) + "\n");
      capturedPromptRef.current = "";

      const data = await callJudge("");
      const rawOut = data.output != null ? String(data.output) : "";
      const err = (data.error || "").trim();
      const status = data.statusDescription || "";

      // Program finished without needing stdin — show raw output only
      if (!err || !programNeedsInput(err, status)) {
        let text = normalizeNl(rawOut);
        if (err) {
          text = (text ? text.replace(/\s*$/, "") + "\n" : "") + err;
        }
        if (text && !text.endsWith("\n")) text += "\n";
        setTranscript(text || t("problems.sandbox_no_output", { ns: "problems" }) + "\n");
        setIsError(!!err);
        setRunMeta({
          time: data.time,
          memory: data.memory,
          status: status || null,
        });
        setLastStdin("");
        setPhase("idle");
        return;
      }

      // Needs input — show only the prompt (hide the exception)
      let prompt = normalizeNl(rawOut);
      if (prompt && !prompt.endsWith("\n")) prompt += "\n";
      capturedPromptRef.current = prompt;
      setTranscript(prompt || "");
      setPhase("awaiting-input");
      setRunMeta(null);
    } catch (err) {
      setIsError(true);
      setTranscript(
        err.response?.data?.message ||
          err.message ||
          t("problems.sandbox_run_failed_msg", { ns: "problems" })
      );
      notify.error(t("problems.sandbox_run_failed", { ns: "problems" }));
      setPhase("idle");
    }
  }, [code, finishWithInput, phase, running, terminalInput, t]);

  const saveProgram = useCallback(async () => {
    if (!code.trim()) {
      notify.error(t("problems.sandbox_nothing_to_save", { ns: "problems" }));
      return;
    }
    const body = {
      title: title.trim() || t("problems.sandbox_untitled", { ns: "problems" }),
      language,
      sourceCode: code,
      stdin: lastStdin || "",
    };
    try {
      setSaving(true);
      if (activeId) {
        const res = await api.put(`/sandbox/${activeId}`, body);
        const saved = res.data?.data;
        notify.success(t("problems.sandbox_updated", { ns: "problems" }));
        if (saved) {
          setActiveId(saved.id);
          setTitle(saved.title);
        }
      } else {
        const res = await api.post("/sandbox", body);
        const saved = res.data?.data;
        notify.success(t("problems.sandbox_saved", { ns: "problems" }));
        if (saved) {
          setActiveId(saved.id);
          setTitle(saved.title);
        }
      }
      await loadPrograms();
    } catch (err) {
      notify.error(err.response?.data?.message || t("problems.sandbox_save_failed", { ns: "problems" }));
    } finally {
      setSaving(false);
    }
  }, [activeId, code, language, lastStdin, loadPrograms, title, t]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.shiftKey) {
        if (e.target === terminalInputRef.current) return;
        e.preventDefault();
        runCode();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveProgram();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [runCode, saveProgram]);

  const onTerminalKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (running) return;
      if (phase === "awaiting-input") {
        finishWithInput(terminalInput);
      } else {
        runCode();
      }
    }
  };

  const requestDelete = (p, e) => {
    e?.stopPropagation?.();
    setDeleteTarget({ id: p.id, title: p.title || t("problems.sandbox_this_program", { ns: "problems" }) });
  };

  const cancelDelete = () => {
    if (!deleting) setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id || deleting) return;
    try {
      setDeleting(true);
      await api.delete(`/sandbox/${deleteTarget.id}`);
      notify.success(t("problems.sandbox_deleted", { ns: "problems" }));
      if (activeId === deleteTarget.id) newDraft();
      setDeleteTarget(null);
      await loadPrograms();
    } catch (err) {
      notify.error(err.response?.data?.message || t("problems.sandbox_delete_failed", { ns: "problems" }));
    } finally {
      setDeleting(false);
    }
  };

  const downloadCurrent = () => {
    if (!code.trim()) {
      notify.error(t("problems.sandbox_nothing_to_download", { ns: "problems" }));
      return;
    }
    downloadBlob(safeDownloadName(title, language), code);
    notify.success(t("problems.sandbox_download_started", { ns: "problems" }));
  };

  const downloadSaved = async (p, e) => {
    e?.stopPropagation?.();
    try {
      const res = await api.get(`/sandbox/${p.id}/download`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = safeDownloadName(p.title, p.language);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      downloadBlob(safeDownloadName(p.title, p.language), p.sourceCode || "");
    }
  };

  const toggleMaximize = () => setMaximized((v) => !v);
  const toggleSavedPanel = () => setShowSavedPanel((v) => !v);

  const transcriptClass = [
    "sandbox-terminal-log",
    !transcript && !running ? "is-placeholder" : "",
    isError ? "is-error" : "",
    running ? "is-running" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const workspace = (
    <div className={`sandbox-page ${maximized ? "is-maximized" : ""}`}>
      <div className="sandbox-header">
        <div className="sandbox-header-brand">
          <div className="sandbox-header-icon" aria-hidden>
            <FaTerminal />
          </div>
          <div>
            <h1>{t("problems.sandbox_title", { ns: "problems" })}</h1>
            <p>
              {t("problems.sandbox_subtitle", { ns: "problems" })}
            </p>
          </div>
        </div>
        <div className="sandbox-actions">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={newDraft}
          >
            <FaPlus aria-hidden />
            <span className="btn-label">{t("problems.sandbox_new", { ns: "problems" })}</span>
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={downloadCurrent}
          >
            <FaDownload aria-hidden />
            <span className="btn-label">{t("problems.sandbox_download", { ns: "problems" })}</span>
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={saveProgram}
            disabled={saving}
          >
            <FaSave aria-hidden />
            <span className="btn-label">
              {saving ? t("problems.sandbox_saving", { ns: "problems" }) : activeId ? t("problems.sandbox_update", { ns: "problems" }) : t("problems.sandbox_save", { ns: "problems" })}
            </span>
          </button>
          <button
            type="button"
            className={`btn btn-outline-secondary btn-sm ${
              showSavedPanel ? "sandbox-saved-toggle-active" : ""
            }`}
            onClick={toggleSavedPanel}
            title={
              showSavedPanel ? t("problems.sandbox_hide_saved", { ns: "problems" }) : t("problems.sandbox_show_saved", { ns: "problems" })
            }
            aria-pressed={showSavedPanel}
          >
            {showSavedPanel ? (
              <FaFolderOpen aria-hidden />
            ) : (
              <FaFolder aria-hidden />
            )}
            <span className="btn-label">
              {t("problems.sandbox_saved_label", { ns: "problems" })}{programs.length > 0 ? ` (${programs.length})` : ""}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={toggleMaximize}
            title={maximized ? t("problems.sandbox_exit_maximize_esc", { ns: "problems" }) : t("problems.sandbox_maximize", { ns: "problems" })}
          >
            {maximized ? <FaCompress aria-hidden /> : <FaExpand aria-hidden />}
            <span className="btn-label">{maximized ? t("problems.sandbox_exit", { ns: "problems" }) : t("problems.sandbox_maximize", { ns: "problems" })}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm btn-run"
            onClick={runCode}
            disabled={running}
            title={
              awaitingInput
                ? t("problems.sandbox_submit_values", { ns: "problems" })
                : t("problems.sandbox_run_program", { ns: "problems" })
            }
          >
            <FaPlay aria-hidden />
            <span className="btn-label">
              {running
                ? t("problems.sandbox_running", { ns: "problems" })
                : awaitingInput
                ? t("problems.sandbox_submit_input", { ns: "problems" })
                : t("problems.sandbox_run", { ns: "problems" })}
            </span>
          </button>
        </div>
      </div>

      <div
        className={`sandbox-layout ${showSavedPanel ? "saved-open" : "saved-closed"}`}
      >
        {showSavedPanel && (
          <aside className="sandbox-sidebar-panel" aria-label={t("problems.sandbox_saved_programs", { ns: "problems" })}>
            <div className="sandbox-sidebar-head">
              <h3>
                <FaFileCode aria-hidden />
                {t("problems.sandbox_saved_programs", { ns: "problems" })}
              </h3>
              <div className="sandbox-sidebar-head-actions">
                <span className="sandbox-status-pill">{programs.length}</span>
                <button
                  type="button"
                  className="sandbox-icon-btn"
                  title={t("problems.sandbox_hide_saved", { ns: "problems" })}
                  aria-label={t("problems.sandbox_hide_saved", { ns: "problems" })}
                  onClick={() => setShowSavedPanel(false)}
                >
                  <FaTimes />
                </button>
              </div>
            </div>
            {loadingList ? (
              <p className="sandbox-empty-list">{t("problems.sandbox_loading", { ns: "problems" })}</p>
            ) : programs.length === 0 ? (
              <div className="sandbox-empty-list">
                <div className="sandbox-empty-icon" aria-hidden>
                  <FaCode />
                </div>
                {t("problems.sandbox_no_programs", { ns: "problems" })}
                <br />
                {t("problems.sandbox_write_click", { ns: "problems" })} <strong>{t("problems.sandbox_save", { ns: "problems" })}</strong>.
              </div>
            ) : (
              <ul className="sandbox-program-list">
                {programs.map((p) => (
                  <li
                    key={p.id}
                    className={`sandbox-program-row ${
                      activeId === p.id ? "is-active" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="sandbox-program-item"
                      onClick={() => openProgram(p)}
                    >
                      <span className="sandbox-program-icon" aria-hidden>
                        <FaFileCode />
                      </span>
                      <span className="sandbox-program-meta">
                        <strong>{p.title}</strong>
                        <span className="sandbox-lang-chip">{p.language}</span>
                        {p.updatedAt && (
                          <span className="sandbox-program-date">
                            {new Date(p.updatedAt).toLocaleDateString()}
                          </span>
                        )}
                      </span>
                    </button>
                    <div className="sandbox-program-actions">
                      <button
                        type="button"
                        className="sandbox-icon-btn sandbox-icon-btn-save"
                        title={t("problems.sandbox_download", { ns: "problems" })}
                        aria-label={t("problems.sandbox_download_aria", { ns: "problems", title: p.title })}
                        onClick={(e) => downloadSaved(p, e)}
                      >
                        <FaDownload />
                      </button>
                      <button
                        type="button"
                        className="sandbox-icon-btn sandbox-icon-btn-delete"
                        title={t("problems.sandbox_delete", { ns: "problems" })}
                        aria-label={t("problems.sandbox_delete_aria", { ns: "problems", title: p.title })}
                        onClick={(e) => requestDelete(p, e)}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <div className="sandbox-main">
          <div className="sandbox-toolbar">
            <div className="sandbox-toolbar-fields">
              <label>
                {t("problems.sandbox_title_label", { ns: "problems" })}
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  placeholder={t("problems.sandbox_program_name", { ns: "problems" })}
                />
              </label>
              <label>
                {t("problems.sandbox_language", { ns: "problems" })}
                <select
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value)}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="sandbox-toolbar-right">
              <span className={`sandbox-status-pill ${dirtyHint.cls}`}>
                {dirtyHint.label}
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm btn-run"
                onClick={runCode}
                disabled={running}
              >
                <FaPlay aria-hidden />
                {running
                  ? t("problems.sandbox_running", { ns: "problems" })
                  : awaitingInput
                  ? t("problems.sandbox_submit_input", { ns: "problems" })
                  : t("problems.sandbox_run", { ns: "problems" })}
              </button>
              <button
                type="button"
                className={`sandbox-tool-btn ${maximized ? "is-active" : ""}`}
                onClick={toggleMaximize}
                title={maximized ? t("problems.sandbox_exit_maximize", { ns: "problems" }) : t("problems.sandbox_maximize", { ns: "problems" })}
              >
                {maximized ? <FaCompress /> : <FaExpand />}
              </button>
            </div>
          </div>

          <div className="sandbox-editor-chrome">
            <div className="sandbox-editor-dots" aria-hidden>
              <span />
              <span />
              <span />
            </div>
            <span className="sandbox-editor-filename">{fileName}</span>
            <span className="sandbox-editor-hint">
              {t("problems.sandbox_editor_hint", { ns: "problems" })}
            </span>
          </div>

          <div className="sandbox-editor-pane">
            <Editor
              height="100%"
              defaultLanguage="python"
              language={MONACO_LANG[language] || "plaintext"}
              theme={monacoTheme}
              value={code}
              onChange={(v) => setCode(v ?? "")}
              loading={<div className="sandbox-editor-loading">{t("problems.sandbox_loading_editor", { ns: "problems" })}</div>}
              options={{
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                minimap: { enabled: maximized },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                wordWrap: "on",
                padding: { top: 14, bottom: 14 },
                smoothScrolling: true,
                cursorBlinking: "smooth",
                renderLineHighlight: "line",
                bracketPairColorization: { enabled: true },
                scrollbar: {
                  vertical: "auto",
                  horizontal: "auto",
                  verticalScrollbarSize: 12,
                  horizontalScrollbarSize: 12,
                  useShadows: true,
                  alwaysConsumeMouseWheel: false,
                },
                overviewRulerLanes: 0,
                fixedOverflowWidgets: true,
              }}
            />
          </div>

          {/* Single interactive terminal — no stdin panel */}
          <div className="sandbox-terminal">
            <div className="sandbox-io-head">
              <span>
                <FaTerminal aria-hidden /> {t("problems.sandbox_terminal", { ns: "problems" })}
              </span>
              <div className="sandbox-console-head-right">
                {awaitingInput && (
                  <span className="sandbox-status-pill is-draft">
                    {t("problems.sandbox_type_input", { ns: "problems" })}
                  </span>
                )}
                {running && (
                  <span className="sandbox-status-pill">{t("problems.sandbox_running", { ns: "problems" })}</span>
                )}
                {!running && runMeta?.status && (
                  <span
                    className={`sandbox-status-pill ${
                      isError ? "is-err" : "is-ok"
                    }`}
                  >
                    {runMeta.status}
                  </span>
                )}
                {!running &&
                  runMeta &&
                  (runMeta.time != null || runMeta.memory != null) && (
                    <span className="sandbox-meta">
                      {runMeta.time != null && (
                        <span className="sandbox-meta-chip">
                          <FaClock style={{ marginRight: 4 }} aria-hidden />
                          {runMeta.time}s
                        </span>
                      )}
                      {runMeta.memory != null && (
                        <span className="sandbox-meta-chip">
                          <FaMicrochip style={{ marginRight: 4 }} aria-hidden />
                          {runMeta.memory} KB
                        </span>
                      )}
                    </span>
                  )}
                <button
                  type="button"
                  className="sandbox-io-clear"
                  onClick={resetIo}
                  disabled={!transcript && phase === "idle"}
                >
                  {t("problems.sandbox_clear", { ns: "problems" })}
                </button>
              </div>
            </div>

            <pre ref={transcriptRef} className={transcriptClass}>
              {transcript || t("problems.sandbox_terminal_hint", { ns: "problems" })}
            </pre>

            <div
              className={`sandbox-terminal-input-row ${
                awaitingInput ? "is-active" : ""
              }`}
            >
              <span className="sandbox-terminal-gt" aria-hidden>
                {awaitingInput ? "❯" : "$"}
              </span>
              <textarea
                ref={terminalInputRef}
                className="sandbox-terminal-input"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                onKeyDown={onTerminalKeyDown}
                disabled={running}
                rows={2}
                placeholder={
                  awaitingInput
                    ? t("problems.sandbox_input_placeholder", { ns: "problems" })
                    : t("problems.sandbox_run_first_placeholder", { ns: "problems" })
                }
                spellCheck={false}
                aria-label={t("problems.sandbox_terminal_input_aria", { ns: "problems" })}
              />
              <button
                type="button"
                className="sandbox-console-send"
                onClick={() => {
                  if (awaitingInput) finishWithInput(terminalInput);
                  else runCode();
                }}
                disabled={running}
                title={awaitingInput ? t("problems.sandbox_submit_input", { ns: "problems" }) : t("problems.sandbox_run", { ns: "problems" })}
              >
                <FaPaperPlane aria-hidden />
                <span>{awaitingInput ? t("problems.sandbox_enter", { ns: "problems" }) : t("problems.sandbox_run", { ns: "problems" })}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {!maximized && <Navbar />}
      <div className={maximized ? undefined : "page-shell"}>
        {!maximized && <Sidebar />}
        {maximized ? (
          workspace
        ) : (
          <div className="page-content">{workspace}</div>
        )}
      </div>

      <ConfirmModal
        show={!!deleteTarget}
        title={t("problems.sandbox_delete_title", { ns: "problems" })}
        message={
          deleteTarget
            ? t("problems.sandbox_delete_msg", { ns: "problems", title: deleteTarget.title })
            : ""
        }
        confirmLabel={deleting ? t("problems.sandbox_deleting", { ns: "problems" }) : t("problems.sandbox_delete", { ns: "problems" })}
        cancelLabel={t("problems.sandbox_keep", { ns: "problems" })}
        confirmVariant="danger"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </>
  );
}
