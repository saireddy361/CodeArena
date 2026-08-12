import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { supportApi } from "../api/supportApi";
import { notify } from "../utils/notify";
import "../styles/support.css";

const CATEGORIES = [
  "Account", "Authentication", "Problem Submission", "Compiler", "Assessment",
  "Certificate", "Skill Path", "Leaderboard", "Profile", "Performance",
  "Bug Report", "Feature Request", "Payment", "UI Issue", "Other",
];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const STATUS_META = {
  OPEN: { label: "status_open", cls: "st-badge-open" },
  PENDING: { label: "status_pending", cls: "st-badge-pending" },
  IN_PROGRESS: { label: "status_in_progress", cls: "st-badge-progress" },
  RESOLVED: { label: "status_resolved", cls: "st-badge-resolved" },
  CLOSED: { label: "status_closed", cls: "st-badge-closed" },
};
const PRIORITY_META = {
  LOW: { label: "priority_low", cls: "st-prio-low" },
  MEDIUM: { label: "priority_medium", cls: "st-prio-medium" },
  HIGH: { label: "priority_high", cls: "st-prio-high" },
  CRITICAL: { label: "priority_critical", cls: "st-prio-critical" },
};
const CATEGORY_LABELS = {
  ACCOUNT: "cat_account", AUTHENTICATION: "cat_authentication", PROBLEM_SUBMISSION: "cat_problem_submission",
  COMPILER: "cat_compiler", ASSESSMENT: "cat_assessment", CERTIFICATE: "cat_certificate",
  SKILL_PATH: "cat_skill_path", LEADERBOARD: "cat_leaderboard", PROFILE: "cat_profile",
  PERFORMANCE: "cat_performance", BUG_REPORT: "cat_bug_report", FEATURE_REQUEST: "cat_feature_request",
  PAYMENT: "cat_payment", UI_ISSUE: "cat_ui_issue", OTHER: "cat_other",
};

const MAX_IMAGES = 5;
const MAX_IMAGE_MB = 5;
const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

function fmtDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function fmtDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  return d.toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function timeAgo(value, t) {
  if (!value) return "";
  const s = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (s < 60) return t("support:time_just_now", { defaultValue: "just now" });
  if (s < 3600) return t("support:time_mins_ago", { count: Math.floor(s / 60), defaultValue: "{{count}}m ago" });
  if (s < 86400) return t("support:time_hours_ago", { count: Math.floor(s / 3600), defaultValue: "{{count}}h ago" });
  if (s < 604800) return t("support:time_days_ago", { count: Math.floor(s / 86400), defaultValue: "{{count}}d ago" });
  return fmtDate(value);
}

function categoryLabel(value, t) {
  const key = CATEGORY_LABELS[value];
  return key ? t(`support:${key}`, { defaultValue: key }) : value || t("support:cat_other", { defaultValue: "Other" });
}

function StBadge({ status, t }) {
  const meta = STATUS_META[status] || { label: status, cls: "st-badge-muted" };
  return <span className={`st-badge ${meta.cls}`}>{t(`support:${meta.label}`, { defaultValue: meta.label })}</span>;
}

function PrioBadge({ priority, t }) {
  const meta = PRIORITY_META[priority] || { label: priority, cls: "st-prio-medium" };
  return <span className={`st-prio ${meta.cls}`}>{t(`support:${meta.label}`, { defaultValue: meta.label })}</span>;
}

function AttachmentImages({ attachments, t }) {
  if (!attachments || attachments.length === 0) return null;
  const images = attachments.filter((a) => a.mimeType?.startsWith("image/"));
  const others = attachments.filter((a) => !a.mimeType?.startsWith("image/"));
  return (
    <div className="st-attachments">
      {images.map((a) => (
        <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="st-attach-img">
          <img src={a.url} alt={a.originalName || t("support:attachment_alt")} loading="lazy" />
        </a>
      ))}
      {others.map((a) => (
        <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="st-attach-file">
          📄 {a.originalName}
        </a>
      ))}
    </div>
  );
}

function Bubble({ msg, isUser, t }) {
  return (
    <div className={`st-msg ${isUser ? "st-msg-user" : "st-msg-admin"}`}>
      <div className="st-msg-head">
        <span className="st-msg-author">{msg.senderName || (isUser ? t("support:author_you", { defaultValue: "You" }) : t("support:author_support", { defaultValue: "Support" }))}</span>
        <span className="st-msg-time">{fmtDateTime(msg.createdAt)}</span>
      </div>
      <div className="st-msg-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.body || ""}</ReactMarkdown>
      </div>
      <AttachmentImages attachments={msg.attachments} t={t} />
    </div>
  );
}

const FAQ_ITEMS = [
  { q: "faq_q1", a: "faq_a1" },
  { q: "faq_q2", a: "faq_a2" },
  { q: "faq_q3", a: "faq_a3" },
  { q: "faq_q4", a: "faq_a4" },
  { q: "faq_q5", a: "faq_a5" },
];

function FaqItem({ q, a, t }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`st-faq-item ${open ? "is-open" : ""}`}>
      <button type="button" className="st-faq-q" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{t(`support:${q}`, { defaultValue: q })}</span>
        <span className="st-faq-icon">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="st-faq-a">{t(`support:${a}`, { defaultValue: a })}</div>}
    </div>
  );
}

function CreateTicketModal({ onClose, onCreated }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const env = useMemo(() => {
    const ua = navigator.userAgent;
    const isMobile = /Android|iPhone|iPad|Mobile/i.test(ua);
    const os = isMobile
      ? /iPhone|iPad/i.test(ua) ? "iOS" : "Android"
      : /Windows/i.test(ua) ? "Windows"
      : /Mac/i.test(ua) ? "macOS"
      : /Linux/i.test(ua) ? "Linux" : "Unknown";
    const browser = /Edg\//i.test(ua) ? "Edge"
      : /Chrome\//i.test(ua) ? "Chrome"
      : /Firefox\//i.test(ua) ? "Firefox"
      : /Safari\//i.test(ua) ? "Safari" : "Unknown";
    return {
      browserInfo: `${browser} on ${os} · ${ua.length > 240 ? ua.slice(0, 240) : ua}`,
      pageUrl: window.location.href,
      time: new Date().toLocaleString(),
      email: localStorage.getItem("email") || "",
      platformVersion: `CodeArena ${(import.meta.env.VITE_APP_VERSION || "2.1.0")}`,
    };
  }, []);

  const addFiles = (list) => {
    const incoming = Array.from(list || []);
    const valid = [];
    let tooBig = false;
    for (const f of incoming) {
      if (!ACCEPTED.includes(f.type)) {
        notify.error(t("support:unsupported_image", { name: f.name }));
        continue;
      }
      if (f.size > MAX_IMAGE_MB * 1024 * 1024) {
        tooBig = true;
        continue;
      }
      valid.push(f);
    }
    if (tooBig) notify.error(t("support:image_too_big", { count: MAX_IMAGE_MB }));
    const combined = [...files, ...valid].slice(0, MAX_IMAGES);
    if (combined.length < files.length + valid.length) {
      notify.error(t("support:max_screenshots", { count: MAX_IMAGES }));
    }
    setFiles(combined);
  };

  const removeFile = (idx) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const submit = async () => {
    if (title.trim().length < 5) return notify.error(t("support:title_min_chars"));
    if (!category) return notify.error(t("support:select_category"));
    if (description.trim().length < 30) return notify.error(t("support:desc_min_chars"));
    if (description.trim().length > 3000) return notify.error(t("support:desc_max_chars"));
    setSubmitting(true);
    try {
      const res = await supportApi.createTicket({
        title: title.trim(),
        category,
        priority,
        description: description.trim(),
        files,
        browserInfo: env.browserInfo,
        pageUrl: env.pageUrl,
        platformVersion: env.platformVersion,
      });
      notify.success(t("support:ticket_submitted"));
      onCreated?.(res.data?.data);
      onClose();
    } catch (err) {
      notify.error(err.response?.data?.message || t("support:failed_submit"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pm-overlay" onClick={onClose}>
      <div className="pm-dialog st-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pm-header">
          <div>
            <div className="pm-kicker">{t("support:page_title")}</div>
            <h2 className="pm-title">{t("support:create_ticket")}</h2>
          </div>
          <button className="pm-close" onClick={onClose} aria-label={t("common.close")}>×</button>
        </div>

        <div className="pm-body">
          <div className="pm-field mb-3">
            <label className="pm-label">{t("support:issue_title")}</label>
            <input
              className="form-control"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("support:issue_title_placeholder")}
              disabled={submitting}
            />
          </div>

          <div className="pm-row-2 mb-3">
            <div className="pm-field">
              <label className="pm-label">{t("support:category_label")}</label>
              <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)} disabled={submitting}>
                <option value="">{t("support:select_placeholder")}</option>
                {CATEGORIES.map((c) => <option key={c} value={c.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}>{c}</option>)}
              </select>
            </div>
            <div className="pm-field">
              <label className="pm-label">{t("support:priority_label")}</label>
              <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)} disabled={submitting}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div className="pm-field mb-3">
            <label className="pm-label">{t("support:description_label")}</label>
            <textarea
              className="form-control st-desc"
              rows={6}
              value={description}
              maxLength={3000}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("support:description_placeholder")}
              disabled={submitting}
            />
            <div className={`st-char-count ${description.length > 0 && description.length < 30 ? "is-invalid" : ""}`}>
              {description.length} / 3000 {description.length > 0 && description.length < 30 ? t("support:min_chars") : ""}
            </div>
          </div>

          <div className="pm-field mb-3">
            <label className="pm-label">{t("support:screenshots_label", { count: MAX_IMAGES })}</label>
            <div
              className={`st-dropzone ${dragOver ? "is-dragging" : ""} ${files.length >= MAX_IMAGES ? "is-full" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
              onClick={() => !submitting && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
            >
              <div className="st-drop-icon">📎</div>
              <p className="st-drop-title">{t("support:drop_title")}</p>
              <p className="st-drop-sub">{t("support:drop_sub", { used: files.length, max: MAX_IMAGES })}</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                hidden
                onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
              />
            </div>
            {files.length > 0 && (
              <div className="st-upload-previews">
                {files.map((f, i) => (
                  <div key={i} className="st-upload-preview">
                    <img src={URL.createObjectURL(f)} alt={f.name} />
                    <button
                      type="button"
                      className="st-upload-remove"
                      onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                      aria-label={t("support:remove_image")}
                    >×</button>
                    <span className="st-upload-name">{f.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="st-env-card">
            <div className="st-env-title">{t("support:env_title")}</div>
            <div className="st-env-grid">
              <div><span>{t("support:env_email")}</span><strong>{env.email || "—"}</strong></div>
              <div><span>{t("support:env_time")}</span><strong>{env.time}</strong></div>
              <div><span>{t("support:env_platform")}</span><strong>{env.platformVersion}</strong></div>
              <div><span>{t("support:env_browser")}</span><strong title={env.browserInfo}>{env.browserInfo.split(" · ")[0]}</strong></div>
              <div className="st-env-wide"><span>{t("support:env_current_page")}</span><strong>{env.pageUrl}</strong></div>
            </div>
          </div>
        </div>

        <div className="pm-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>{t("common.cancel")}</button>
          <button className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? t("support:submitting") : t("support:submit_ticket")}
          </button>
        </div>
      </div>
    </div>
  );
}

function TicketCard({ ticket, onView, onClose, t }) {
  return (
    <div className="st-card">
      <div className="st-card-top">
        <div>
          <code className="st-ticket-id">{ticket.ticketId}</code>
          <h3 className="st-card-title">{ticket.title}</h3>
        </div>
        <div className="st-card-badges">
          <StBadge status={ticket.status} t={t} />
          <PrioBadge priority={ticket.priority} t={t} />
        </div>
      </div>
      <div className="st-card-meta">
        <span>📂 {categoryLabel(ticket.category, t)}</span>
        <span>{t("support:created", { time: timeAgo(ticket.createdAt, t) })}</span>
        <span>{t("support:updated", { time: timeAgo(ticket.updatedAt, t) })}</span>
        {ticket.assignedAdminName && <span>👤 {ticket.assignedAdminName}</span>}
        {ticket.lastReplyAt && (
          <span className="st-card-last-reply">
            {t("support:last_reply", {
              role: ticket.lastReplyRole === "ADMIN" ? t("support:author_support") : t("support:author_you"),
              time: timeAgo(ticket.lastReplyAt, t),
            })}
          </span>
        )}
      </div>
      <div className="st-card-actions">
        <button className="btn btn-primary btn-sm" onClick={() => onView(ticket)}>{t("support:view")}</button>
        {ticket.status !== "CLOSED" && ticket.status !== "RESOLVED" && (
          <button className="btn btn-outline-secondary btn-sm" onClick={() => onClose(ticket)}>{t("support:close_ticket")}</button>
        )}
      </div>
    </div>
  );
}

function ConversationModal({ ticketId, onClose, onUpdated }) {
  const { t } = useTranslation();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await supportApi.getTicket(ticketId);
      setTicket(res.data?.data);
    } catch {
      notify.error(t("support:failed_load"));
    } finally {
      setLoading(false);
    }
  }, [ticketId, t]);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [ticket?.messages?.length]);

  const send = async () => {
    if (!body.trim()) return notify.error(t("support:message_empty"));
    setSending(true);
    try {
      const res = await supportApi.reply(ticketId, body.trim(), files);
      setTicket(res.data?.data);
      setBody("");
      setFiles([]);
      onUpdated?.(res.data?.data);
    } catch (err) {
      notify.error(err.response?.data?.message || t("support:failed_send_reply"));
    } finally {
      setSending(false);
    }
  };

  const closeTicket = async () => {
    try {
      const res = await supportApi.close(ticketId);
      setTicket(res.data?.data);
      onUpdated?.(res.data?.data);
      notify.success(t("support:ticket_closed"));
    } catch (err) {
      notify.error(err.response?.data?.message || t("support:failed_close"));
    }
  };

  if (loading) {
    return (
      <div className="pm-overlay" onClick={onClose}>
        <div className="pm-dialog st-conv-dialog">
          <div className="pm-header"><div><h2 className="pm-title">{t("support:loading_conversation")}</h2></div>
            <button className="pm-close" onClick={onClose}>×</button></div>
          <div className="st-conv-loading"><div className="spinner spinner-primary" /></div>
        </div>
      </div>
    );
  }
  if (!ticket) return null;

  const closed = ticket.status === "CLOSED";
  return (
    <div className="pm-overlay" onClick={onClose}>
      <div className="pm-dialog st-conv-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="pm-header st-conv-header">
          <div>
            <div className="pm-kicker">{categoryLabel(ticket.category, t)} · {ticket.ticketId}</div>
            <h2 className="pm-title">{ticket.title}</h2>
          </div>
          <div className="st-conv-header-right">
            <StBadge status={ticket.status} t={t} />
            <PrioBadge priority={ticket.priority} t={t} />
            <button className="pm-close" onClick={onClose} aria-label={t("common.close")}>×</button>
          </div>
        </div>

        <div className="st-conv-meta-bar">
          <span>{t("support:meta_created", { time: fmtDate(ticket.createdAt) })}</span>
          {ticket.assignedAdminName && <span>{t("support:meta_assigned", { name: ticket.assignedAdminName })}</span>}
          {ticket.closedAt && <span>{t("support:meta_closed", { time: fmtDate(ticket.closedAt) })}</span>}
          <span>{t("support:meta_messages", { count: ticket.replyCount ?? 0 })}</span>
        </div>

        <div className="st-conv-body" ref={scrollRef}>
          {(ticket.messages || []).map((m) => (
            <Bubble key={m.id} msg={m} isUser={m.senderRole === "USER"} t={t} />
          ))}
          {closed && (
            <div className="st-closed-banner">
              {t("support:conv_closed_banner")}
            </div>
          )}
        </div>

        {!closed && (
          <div className="st-conv-input">
            <textarea
              className="form-control"
              rows={3}
              value={body}
              maxLength={3000}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t("support:reply_placeholder")}
              disabled={sending}
            />
            <div className="st-conv-input-row">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                hidden
                onChange={(e) => {
                  const valid = Array.from(e.target.files || []).filter((f) => ACCEPTED.includes(f.type));
                  if (valid.length < (e.target.files?.length || 0)) notify.error(t("support:only_images_supported"));
                  setFiles((prev) => [...prev, ...valid].slice(0, MAX_IMAGES));
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={sending || files.length >= MAX_IMAGES}
              >
                📎 {files.length > 0 ? t("support:attached_count", { count: files.length }) : t("support:attach")}
              </button>
              {files.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setFiles([])}
                  disabled={sending}
                >
                  {t("support:clear_attachments", { count: files.length })}
                </button>
              )}
              <div className="st-conv-send-wrap">
                <button className="btn btn-outline-secondary btn-sm" onClick={closeTicket} disabled={sending}>{t("support:close_ticket")}</button>
                <button className="btn btn-primary btn-sm" onClick={send} disabled={sending || !body.trim()}>
                  {sending ? t("support:sending") : t("support:send")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SupportCenter() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [view, setView] = useState("my-tickets"); // my-tickets | faq
  const [showCreate, setShowCreate] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openTicket, setOpenTicket] = useState(null);
  const [unread, setUnread] = useState(0);
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const load = useCallback(async () => {
    try {
      const [ticketsRes, notifRes, unreadRes] = await Promise.all([
        supportApi.myTickets(),
        supportApi.notifications(),
        supportApi.unreadCount(),
      ]);
      setTickets(ticketsRes.data?.data || []);
      setNotifs(notifRes.data?.data || []);
      setUnread(unreadRes.data?.data || 0);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        t.ticketId?.toLowerCase().includes(q) ||
        t.title?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q) ||
        t.status?.toLowerCase().includes(q),
    );
  }, [tickets, search]);

  const markNotifsRead = async () => {
    await supportApi.markNotificationsRead().catch(() => {});
    setUnread(0);
    setShowNotifs(false);
  };

  // Open the exact ticket a notification references — no generic dashboard redirect.
  const openTicketFromNotif = async (n) => {
    setShowNotifs(false);
    setView("my-tickets");
    if (!n?.ticketId) return;
    let ticket = tickets.find((x) => x.ticketId === n.ticketId);
    if (!ticket) {
      try {
        const res = await supportApi.myTickets();
        const all = res.data?.data || [];
        setTickets(all);
        ticket = all.find((x) => x.ticketId === n.ticketId);
      } catch {
        /* ignore */
      }
    }
    if (ticket) setOpenTicket(ticket);
    else notify.error(t("support:failed_load"));
    supportApi.markNotificationsRead().catch(() => {});
    setUnread(0);
  };

  // Global bell navigates here with { openTicketId } — open that ticket directly.
  useEffect(() => {
    const id = location.state?.openTicketId;
    if (id) {
      openTicketFromNotif({ ticketId: id });
      navigate(".", { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.openTicketId]);

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          {/* Hero */}
          <div className="st-hero">
            <div className="st-hero-inner">
              <div className="st-hero-badge">{t("support:help_desk")}</div>
              <h1 className="st-hero-title">{t("support:page_title")}</h1>
              <p className="st-hero-sub">{t("support:hero_sub")}</p>
              <div className="st-hero-actions">
                <button className="btn btn-primary" onClick={() => setShowCreate(true)}>{t("support:create_ticket_btn")}</button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setView("my-tickets")}
                >
                  {t("support:my_tickets")} {tickets.length > 0 ? `(${tickets.length})` : ""}
                </button>
                <button className="btn btn-secondary" onClick={() => setView("faq")}>{t("support:faq")}</button>
              </div>
              <div className="st-hero-search">
                <input
                  className="form-control search-input"
                  placeholder={t("support:search_placeholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Notifications strip */}
          {unread > 0 && (
            <button type="button" className="st-notif-strip" onClick={() => setShowNotifs(true)}>
              {unread > 1
                ? t("support:notif_strip_other", { count: unread })
                : t("support:notif_strip_one", { count: unread })}
            </button>
          )}

          {/* Notifications modal */}
          {showNotifs && (
            <div className="pm-overlay" onClick={() => setShowNotifs(false)}>
              <div className="pm-dialog" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
                <div className="pm-header">
                  <div><div className="pm-kicker">{t("support:inbox")}</div><h2 className="pm-title">{t("support:notifications_title")}</h2></div>
                  <button className="pm-close" onClick={() => setShowNotifs(false)} aria-label={t("common.close")}>×</button>
                </div>
                <div className="pm-body">
                  {notifs.length === 0 ? (
                    <p className="text-muted">{t("support:no_notifications")}</p>
                  ) : (
                    <div className="st-notif-list">
                      {notifs.map((n) => (
                        <div key={n.id} className={`st-notif ${n.read ? "" : "is-unread"}`}>
                          <div className="st-notif-title">{n.title}</div>
                          <div className="st-notif-body">{n.body}</div>
                          <div className="st-notif-actions">
                            <span className="st-notif-time">{timeAgo(n.createdAt, t)}</span>
                            {n.ticketId && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openTicketFromNotif(n)}
                              >
                                {t("support:open_ticket")}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="pm-footer">
                  <button className="btn btn-primary" onClick={markNotifsRead}>{t("support:mark_all_read")}</button>
                </div>
              </div>
            </div>
          )}

          {/* My Tickets / FAQ */}
          {view === "my-tickets" ? (
            <div className="st-section">
              <div className="st-section-head">
                <h2 className="st-section-title">{t("support:my_tickets")}</h2>
                <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>{t("support:new_ticket")}</button>
              </div>
              {loading ? (
                <div className="st-empty">
                  <div className="spinner spinner-primary" />
                  <p className="text-muted">{t("support:loading")}</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="st-empty">
                  <div className="st-empty-icon">🎫</div>
                  <h3>{search ? t("support:no_tickets_search") : t("support:no_tickets_yet")}</h3>
                  <p className="text-muted">
                    {search ? t("support:no_tickets_search_desc") : t("support:no_tickets_desc")}
                  </p>
                  {!search && (
                    <button className="btn btn-primary" onClick={() => setShowCreate(true)}>{t("support:create_ticket")}</button>
                  )}
                </div>
              ) : (
                <div className="st-list">
                  {filtered.map((ticket) => (
                    <TicketCard key={ticket.id} ticket={ticket} t={t} onView={setOpenTicket} onClose={async (tk) => {
                      try {
                        await supportApi.close(tk.id);
                        notify.success(t("support:ticket_closed"));
                        load();
                      } catch (err) {
                        notify.error(err.response?.data?.message || t("support:failed_close"));
                      }
                    }} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="st-section">
              <div className="st-section-head">
                <h2 className="st-section-title">{t("support:faq_title")}</h2>
              </div>
              <div className="st-faq">
                {FAQ_ITEMS.map((item) => <FaqItem key={item.q} q={item.q} a={item.a} t={t} />)}
              </div>
              <div className="st-faq-contact">
                {t("support:faq_contact_before")}{" "}
                <button className="btn btn-link" onClick={() => setShowCreate(true)}>{t("support:faq_contact_btn")}</button>{" "}
                {t("support:faq_contact_after")}
              </div>
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateTicketModal
          onClose={() => setShowCreate(false)}
          onCreated={() => load()}
        />
      )}
      {openTicket && (
        <ConversationModal
          ticketId={openTicket.id}
          onClose={() => setOpenTicket(null)}
          onUpdated={() => load()}
        />
      )}
    </>
  );
}
