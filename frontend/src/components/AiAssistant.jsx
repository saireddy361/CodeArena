import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { aiApi } from "../api/aiApi";
import { notify } from "../utils/notify";
import "../styles/assistant.css";

const SESSION_KEY = "ca:ai:session";
const HISTORY_KEY = "ca:ai:history";
const RECENT_KEY = "ca:ai:recent";
const GREETED_FLAG = "ca:ai:just-logged-in";

const DEFAULT_PROMPT_KEYS = [
  "comp.ai_prompt_java_count",
  "comp.ai_prompt_certificate",
  "comp.ai_prompt_latest_submissions",
  "comp.ai_prompt_strong_language",
  "comp.ai_prompt_next",
];

const SPRING = { type: "spring", stiffness: 380, damping: 28, mass: 0.9 };
const FADE = { duration: 0.18, ease: "easeOut" };

/**
 * FAB animation variants — each carries its own transition so the infinite
 * idle loop (slow float/breathe/sway) never leaks into hover/tap springs.
 */
const fabVariants = {
  idle: {
    y: [0, -7, 0],
    scale: [1, 1.03, 1],
    rotate: [0, 2, -2, 0],
    transition: {
      y: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
      scale: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
      rotate: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
    },
  },
  hover: {
    y: -14,
    scale: 1.08,
    rotate: 0,
    transition: { duration: 0.25, ease: "easeOut" },
  },
  tap: {
    scale: 0.92,
    y: -6,
    transition: { duration: 0.12, ease: "easeOut" },
  },
  open: {
    scale: 0,
    opacity: 0,
    rotate: 90,
    transition: SPRING,
  },
};

/** 5 lazy particles drifting around the launcher. Pure transform/opacity. */
const PARTICLES = [
  { x: -6, y: 6, size: 5, dur: 4.2, delay: 0.0, dx: -6, color: "#818CF8" },
  { x: 70, y: 2, size: 4, dur: 5.1, delay: 0.7, dx: 7, color: "#22D3EE" },
  { x: 14, y: -8, size: 3, dur: 3.7, delay: 1.3, dx: 5, color: "#C084FC" },
  { x: 58, y: 62, size: 4, dur: 4.7, delay: 0.3, dx: -5, color: "#818CF8" },
  { x: 0, y: 66, size: 3, dur: 5.6, delay: 1.8, dx: 4, color: "#22D3EE" },
];

function getSessionId() {
  let sid = localStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    return [];
  }
}

function persistRecent(next) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

/** Voice input via the Web Speech API when the browser supports it. */
function useVoiceInput() {
  const supported =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const recRef = useRef(null);

  const reset = useCallback(() => setText(""), []);

  const start = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    const uiLang = localStorage.getItem("i18nextLng") || "en";
    rec.lang = uiLang.startsWith("hi") ? "hi-IN" : uiLang.startsWith("te") ? "te-IN" : "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || "";
      setText(transcript);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }, []);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }, []);

  return { supported: !!supported, listening, start, stop, reset, voiceText: text };
}

/* ------------------------------------------------------------------ *
 *  Animated AI mascot — blinks, breathes, glows; orbits when thinking.
 * ------------------------------------------------------------------ */
function AiMascot({ thinking = false, size = "md" }) {
  return (
    <div className={`ai-mascot ai-mascot-${size}`} aria-hidden="true">
      <span className="ai-mascot-antenna">
        <i />
      </span>
      <span className="ai-mascot-halo" />
      <span className="ai-mascot-head">
        <span className="ai-mascot-eyes">
          <i className="ai-mascot-eye is-l" />
          <i className="ai-mascot-eye is-r" />
        </span>
        <span className="ai-mascot-mouth" />
      </span>
      <AnimatePresence>
        {thinking && (
          <motion.span
            className="ai-mascot-orbit"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE}
          >
            <i />
            <i />
            <i />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------- *
 *  Status indicator rendered on the launcher: idle / listening /
 *  thinking / answering / success / error.
 * ---------------------------------------------------------------- */
function FabStatus({ status }) {
  return (
    <span className={`ai-fab-status is-${status}`} aria-hidden="true">
      {status === "listening" && (
        <span className="ai-wave">
          <i />
          <i />
          <i />
        </span>
      )}
      {status === "thinking" && (
        <span className="ai-think-dots">
          <i />
          <i />
          <i />
        </span>
      )}
      {status === "answering" && (
        <span className="ai-sparkles">
          <i />
          <i />
          <i />
        </span>
      )}
      {(status === "idle" || status === "success" || status === "error") && (
        <span className="ai-fab-dot" />
      )}
    </span>
  );
}

/* ---------------------------------------------------------------- *
 *  Chat message bubble with markdown + animated entry.
 * ---------------------------------------------------------------- */
function Message({ msg, streaming }) {
  const isUser = msg.role === "USER";
  return (
    <motion.div
      className={`ai-msg ${isUser ? "ai-msg-user" : "ai-msg-bot"} ${streaming ? "is-streaming" : ""}`}
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {!isUser && (
        <span className="ai-msg-avatar">
          <AiMascot size="xs" thinking={streaming} />
        </span>
      )}
      <div className="ai-bubble">
        {!isUser && (
          <div className="ai-bubble-label">
            {msg.name || "CodeArena AI"}
            {streaming && (
              <span className="ai-typing-dots">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
        )}
        <div className="ai-markdown">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
        </div>
      </div>
    </motion.div>
  );
}

export default function AiAssistant() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [streamingId, setStreamingId] = useState(null);
  const [suggestions, setSuggestions] = useState(() =>
    DEFAULT_PROMPT_KEYS.map((k) => t(k, { defaultValue: k })),
  );
  const [engine, setEngine] = useState(null);
  const [size, setSize] = useState({ w: 400, h: 560 });
  const [resizing, setResizing] = useState(false);
  const [unread, setUnread] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [greetingIdx, setGreetingIdx] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
  const [pulse, setPulse] = useState(null); // { kind, id } notification pulse
  const [flash, setFlash] = useState(null); // { status, id } transient status
  const [recent, setRecent] = useState(loadRecent);

  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const fabRef = useRef(null);
  const flashTimer = useRef(null);
  const location = useLocation();

  const voice = useVoiceInput();
  const sid = useMemo(getSessionId, []);

  /* ---------------- restore history ---------------- */
  useEffect(() => {
    const cached = localStorage.getItem(HISTORY_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setMessages(parsed);
      } catch {
        /* ignore */
      }
    }
    aiApi
      .history(sid)
      .then((res) => {
        const data = res.data?.data || [];
        if (data.length > 0) {
          setMessages(data);
        }
      })
      .catch(() => {
        /* offline — keep cache */
      });
  }, [sid]);

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(messages));
  }, [messages]);

  /* ---------------- autoscroll ---------------- */
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing, streamingId]);

  /* ---------------- voice transcript ---------------- */
  useEffect(() => {
    if (voice.voiceText) {
      setInput(voice.voiceText);
      voice.reset();
    }
  }, [voice.voiceText]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------------- greeting bubble (once after login) ---------------- */
  useEffect(() => {
    if (!localStorage.getItem(GREETED_FLAG)) return;
    localStorage.removeItem(GREETED_FLAG);
    setGreetingIdx(Math.floor(Math.random() * 3));
    setGreeting(true);
    const timer = setTimeout(() => setGreeting(false), 8000);
    return () => clearTimeout(timer);
  }, []);

  /* ---------------- transient status flash ---------------- */
  const triggerFlash = useCallback((status) => {
    setFlash({ status, id: Date.now() });
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => {
      setFlash((f) => (f && f.status === status ? null : f));
    }, 2200);
  }, []);

  /* ---------------- notification pulse from app toasts ---------------- */
  useEffect(() => {
    const onNotify = (e) => {
      const kind = e.detail?.kind;
      triggerFlash(kind === "error" ? "error" : "success");
      if (!open) setUnread((u) => u + 1);
      setPulse({ kind: kind === "error" ? "error" : "success", id: Date.now() });
    };
    window.addEventListener("ca:ai:notify", onNotify);
    return () => window.removeEventListener("ca:ai:notify", onNotify);
  }, [open, triggerFlash]);

  /* Clear the pending flash timer only on unmount — never on open toggles. */
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  /* ---------------- focus + escape ---------------- */
  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 280);
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setTimeout(() => fabRef.current?.focus(), 280);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  /* ---------------- live status ---------------- */
  const status = useMemo(() => {
    if (flash) return flash.status;
    if (voice.listening) return "listening";
    if (streamingId) return "answering";
    if (typing) return "thinking";
    return "idle";
  }, [flash, voice.listening, streamingId, typing]);

  /* ---------------- hide on auth / landing / guest pages ---------------- */
  const hiddenPath = useMemo(() => {
    const p = location.pathname;
    return (
      p === "/" ||
      p === "/login" ||
      p === "/register" ||
      p === "/forgot-password" ||
      p.startsWith("/verify") ||
      p.startsWith("/assessments/join")
    );
  }, [location.pathname]);

  if (hiddenPath) return null;

  /* ---------------- actions ---------------- */
  const close = () => {
    setOpen(false);
    setTimeout(() => fabRef.current?.focus(), 280);
  };

  const toggle = () => {
    if (!open) setUnread(0);
    setRippleKey(Date.now());
    setOpen((o) => !o);
  };

  const send = async (textOverride) => {
    const text = (textOverride ?? (voice.voiceText || input)).trim();
    if (!text || loading) return;

    // Clear the composer for the next message (typed or voice). Chip
    // suggestions (textOverride) don't touch a draft the user is typing.
    if (voice.voiceText) voice.reset();
    if (!textOverride) setInput("");

    setRecent((prev) => {
      const next = [text, ...prev.filter((x) => x !== text)].slice(0, 4);
      persistRecent(next);
      return next;
    });

    const userMsg = { role: "USER", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    setTyping(true);
    const botId = `bot-${Date.now()}`;
    let fallbackTriggered = false;

    const fallbackChat = async () => {
      if (fallbackTriggered) return;
      fallbackTriggered = true;
      try {
        const res = await aiApi.chat({
          message: text,
          page: location.pathname,
          sessionId: sid,
          uiLang: localStorage.getItem("i18nextLng") || "en",
        });
        const data = res.data?.data;
        const reply =
          data?.reply ||
          t("comp.ai_fallback_reply", { defaultValue: "Sorry, I couldn't process that." });
        if (data?.engine) setEngine(data.engine);
        if (data?.suggestions?.length) setSuggestions(data.suggestions);
        setTyping(false);
        setMessages((prev) => [...prev, { role: "ASSISTANT", content: reply, id: botId }]);
        setLoading(false);
        if (!open) setUnread((u) => u + 1);
      } catch (err) {
        setTyping(false);
        setLoading(false);
        triggerFlash("error");
        notify.error(
          err.response?.data?.message ||
            t("comp.ai_failed_to_reach", { defaultValue: "Failed to reach the assistant" }),
        );
        setMessages((prev) => [
          ...prev,
          {
            role: "ASSISTANT",
            content: t("comp.ai_network_error", {
              defaultValue: "Sorry — I hit a network error. Please try again.",
            }),
          },
        ]);
      }
    };

    try {
      await aiApi.chatStream(
        {
          message: text,
          page: location.pathname,
          sessionId: sid,
          uiLang: localStorage.getItem("i18nextLng") || "en",
        },
        {
          onDelta: (chunk) => {
            setTyping(false);
            setStreamingId(botId);
            setMessages((prev) => {
              const exists = prev.some((m) => m.id === botId);
              const base = exists ? prev : [...prev, { role: "ASSISTANT", content: "", id: botId }];
              return base.map((m) => (m.id === botId ? { ...m, content: m.content + chunk } : m));
            });
          },
          onDone: (data) => {
            const reply = data?.reply || "";
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, content: reply || m.content } : m)),
            );
            if (data?.suggestions?.length) setSuggestions(data.suggestions);
            if (data?.engine) setEngine(data.engine);
            setStreamingId(null);
            setTyping(false);
            setLoading(false);
            if (!open) setUnread((u) => u + 1);
          },
          onError: (err) => {
            setStreamingId(null);
            setTyping(false);
            setLoading(false);
            triggerFlash("error");
            notify.error(
              err?.message ||
                t("comp.ai_failed_to_reach", { defaultValue: "Failed to reach the assistant" }),
            );
            setMessages((prev) => {
              if (!prev.some((m) => m.id === botId)) {
                return [
                  ...prev,
                  {
                    role: "ASSISTANT",
                    content: t("comp.ai_network_error", {
                      defaultValue: "Sorry — I hit a network error. Please try again.",
                    }),
                  },
                ];
              }
              return prev.map((m) =>
                m.id === botId && !m.content
                  ? {
                      ...m,
                      content: t("comp.ai_network_error", {
                        defaultValue: "Sorry — I hit a network error. Please try again.",
                      }),
                    }
                  : m,
              );
            });
            fallbackChat().catch(() => {});
          },
        },
      );
    } catch {
      await fallbackChat();
    }
  };

  const clearChat = async () => {
    setMessages([]);
    setSuggestions(DEFAULT_PROMPT_KEYS.map((k) => t(k, { defaultValue: k })));
    localStorage.removeItem(HISTORY_KEY);
    try {
      await aiApi.clear(sid);
    } catch {
      /* ignore */
    }
  };

  const onResize = (e) => {
    if (!resizing) return;
    const w = Math.max(320, Math.min(560, window.innerWidth - 32 - (window.innerWidth - e.clientX)));
    const h = Math.max(400, Math.min(720, e.clientY - 16));
    setSize({ w, h });
  };

  const statusText =
    status === "listening"
      ? t("comp.ai_listening_status", { defaultValue: "Listening…" })
      : status === "thinking"
        ? t("comp.ai_thinking_status", { defaultValue: "Thinking…" })
        : status === "answering"
          ? t("comp.ai_answering_status", { defaultValue: "Answering…" })
          : t("comp.ai_online_status", { defaultValue: "Online · Ask me anything" });

  return (
    <div className="ai-widget" style={resizing ? { userSelect: "none" } : undefined}>
      {/* Soft backdrop blur when the panel is open */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="ai-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FADE}
            onClick={close}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* ------------------------- Launcher ------------------------- */}
      <div
        className="ai-launcher"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        {/* Tooltip */}
        <AnimatePresence>
          {hovered && !open && (
            <motion.div
              className="ai-tooltip"
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.94 }}
              transition={FADE}
              role="tooltip"
            >
              <strong>{t("comp.ai_tooltip_title", { defaultValue: "Need help?" })}</strong>
              <span>{t("comp.ai_tooltip_subtitle", { defaultValue: "Ask CodeArena AI" })}</span>
              <i className="ai-tooltip-arrow" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Greeting bubble — once after login, disappears after 8s */}
        <AnimatePresence>
          {greeting && !open && (
            <motion.div
              className="ai-greeting"
              initial={{ opacity: 0, y: 10, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              role="status"
            >
              <p>
                {t(`comp.ai_greeting_${greetingIdx + 1}`, {
                  defaultValue: "👋 Welcome back! Need help?",
                })}
              </p>
              <i className="ai-greeting-arrow" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating particles */}
        {!open &&
          !reduce &&
          PARTICLES.map((p, i) => (
            <motion.span
              key={i}
              className="ai-particle"
              style={{ left: p.x, top: p.y, width: p.size, height: p.size, background: p.color }}
              animate={{
                y: [0, -18, 0],
                x: [0, p.dx, 0],
                opacity: [0.12, 0.75, 0.12],
                scale: [0.8, 1.2, 0.8],
              }}
              transition={{
                duration: p.dur,
                repeat: Infinity,
                ease: "easeInOut",
                delay: p.delay,
              }}
              aria-hidden="true"
            />
          ))}

        {/* Notification pulse ring */}
        <AnimatePresence>
          {pulse && !open && (
            <motion.span
              key={pulse.id}
              className={`ai-pulse-ring ${pulse.kind === "error" ? "is-error" : "is-success"}`}
              initial={{ scale: 0.5, opacity: 0.9 }}
              animate={{ scale: 2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* The animated FAB */}
        <motion.button
          ref={fabRef}
          type="button"
          className={`ai-fab ${open ? "is-open" : ""}`}
          onClick={toggle}
          aria-label={t("comp.ai_assistant", { defaultValue: "AI Assistant" })}
          aria-haspopup="dialog"
          aria-expanded={open}
          tabIndex={open ? -1 : 0}
          aria-hidden={open || undefined}
          style={{ pointerEvents: open ? "none" : "auto" }}
          variants={fabVariants}
          initial={reduce ? false : "idle"}
          animate={open ? "open" : reduce ? undefined : "idle"}
          whileHover={reduce || open ? undefined : "hover"}
          whileTap={reduce ? undefined : "tap"}
        >
          <span className="ai-fab-glow" />
          <span className="ai-fab-ring" />
          <span className="ai-fab-glass" />
          <AiMascot thinking={status === "thinking" || status === "answering"} />
          <FabStatus status={status} />

          {rippleKey > 0 && (
            <motion.span
              key={rippleKey}
              className="ai-fab-ripple"
              initial={{ scale: 0, opacity: 0.5 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              onAnimationComplete={() => setRippleKey(0)}
              aria-hidden="true"
            />
          )}

          {!open && unread > 0 && (
            <motion.span
              className="ai-unread-badge"
              initial={{ scale: 0.3 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 20 }}
            >
              {unread > 9 ? "9+" : unread}
            </motion.span>
          )}
        </motion.button>
      </div>

      {/* ------------------------- Chat panel ------------------------- */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="ai-panel"
            style={{ width: size.w, height: size.h }}
            initial={{ opacity: 0, scale: 0.55, y: 32 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.55, y: 32 }}
            transition={SPRING}
            role="dialog"
            aria-modal="false"
            aria-label={t("comp.ai_assistant_dialog", { defaultValue: "CodeArena AI Assistant" })}
            onMouseMove={onResize}
            onMouseUp={() => setResizing(false)}
          >
            <header className="ai-header">
              <span className="ai-header-avatar">
                <AiMascot size="sm" thinking={status === "thinking" || status === "answering"} />
              </span>
              <div className="ai-header-info">
                <strong>CodeArena AI</strong>
                <span className="ai-header-status">
                  <i className={`ai-status-dot is-${status}`} />
                  {statusText}
                  {engine && (
                    <em
                      className={`ai-engine-badge ${engine === "gemini" ? "is-gemini" : "is-local"}`}
                    >
                      {engine === "gemini"
                        ? t("comp.ai_engine_gemini", { defaultValue: "⚡ Gemini" })
                        : t("comp.ai_engine_local", { defaultValue: "AI" })}
                    </em>
                  )}
                </span>
              </div>
              <div className="ai-header-actions">
                <button
                  type="button"
                  className="ai-icon-btn"
                  onClick={clearChat}
                  title={t("comp.ai_clear_conversation", { defaultValue: "Clear conversation" })}
                  aria-label={t("comp.ai_clear_conversation", {
                    defaultValue: "Clear conversation",
                  })}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    <line x1="10" y1="11" x2="10" y2="17" />
                    <line x1="14" y1="11" x2="14" y2="17" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="ai-icon-btn"
                  onClick={close}
                  title={t("comp.ai_close", { defaultValue: "Close" })}
                  aria-label={t("comp.ai_close", { defaultValue: "Close" })}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            </header>

            <div className="ai-body" ref={bodyRef}>
              {messages.length === 0 && (
                <div className="ai-welcome">
                  <div className="ai-welcome-mascot">
                    <AiMascot size="lg" thinking={status === "thinking"} />
                  </div>
                  <h3>{t("comp.ai_welcome_title", { defaultValue: "Hi! I'm the CodeArena AI Assistant" })}</h3>

                  {recent.length > 0 && (
                    <div className="ai-chip-row">
                      <span className="ai-chip-label">
                        {t("comp.ai_recent_chats", { defaultValue: "Recent chats" })}
                      </span>
                      {recent.map((r) => (
                        <button key={r} type="button" className="ai-chip" onClick={() => send(r)}>
                          {r}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="ai-chip-row">
                    <span className="ai-chip-label">
                      {t("comp.ai_suggested", { defaultValue: "Suggested questions" })}
                    </span>
                    {suggestions.map((s) => (
                      <button key={s} type="button" className="ai-chip" onClick={() => send(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <Message key={m.id || i} msg={m} streaming={m.id === streamingId} />
              ))}

              {typing && (
                <motion.div
                  className="ai-msg ai-msg-bot"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <span className="ai-msg-avatar">
                    <AiMascot size="xs" thinking />
                  </span>
                  <div className="ai-bubble">
                    <div className="ai-typing">
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {suggestions.length > 0 && messages.length > 0 && (
              <div className="ai-suggestions">
                {suggestions.map((s) => (
                  <button key={s} type="button" className="ai-chip" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            <footer className="ai-footer">
              {voice.supported && (
                <button
                  type="button"
                  className={`ai-icon-btn ai-mic ${voice.listening ? "is-listening" : ""}`}
                  onClick={voice.listening ? voice.stop : voice.start}
                  title={
                    voice.listening
                      ? t("comp.ai_stop_listening", { defaultValue: "Stop listening" })
                      : t("comp.ai_speak_question", { defaultValue: "Speak your question" })
                  }
                  aria-label={
                    voice.listening
                      ? t("comp.ai_stop_listening", { defaultValue: "Stop listening" })
                      : t("comp.ai_speak_question", { defaultValue: "Speak your question" })
                  }
                >
                  {voice.listening ? (
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="6" width="4" height="12" rx="1" />
                      <rect x="14" y="6" width="4" height="12" rx="1" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="22" />
                    </svg>
                  )}
                </button>
              )}
              <input
                ref={inputRef}
                className="ai-input"
                value={voice.voiceText || input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder={
                  voice.listening
                    ? t("comp.ai_listening_placeholder", { defaultValue: "Listening…" })
                    : t("comp.ai_ask_placeholder", { defaultValue: "Ask about your progress…" })
                }
                disabled={loading || voice.listening}
                aria-label={t("comp.ai_ask_placeholder", { defaultValue: "Ask about your progress…" })}
              />
              <button
                type="button"
                className="ai-send"
                onClick={() => send()}
                disabled={loading || !(voice.voiceText || input).trim()}
                aria-label={t("comp.ai_send", { defaultValue: "Send" })}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 19V5" />
                  <path d="m5 12 7-7 7 7" />
                </svg>
              </button>
            </footer>

            <div
              className="ai-resize-handle"
              onMouseDown={(e) => {
                e.preventDefault();
                setResizing(true);
              }}
              onMouseUp={() => setResizing(false)}
              title={t("comp.ai_drag_resize", { defaultValue: "Drag to resize" })}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
