import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Layout from "../components/Layout";
import { supportApi } from "../api/supportApi";
import { notify } from "../utils/notify";
import "../styles/support.css";

const STATUSES = ["OPEN", "PENDING", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const CATEGORY_OPTIONS = [
  { value: "ACCOUNT", key: "cat_account" },
  { value: "AUTHENTICATION", key: "cat_authentication" },
  { value: "PROBLEM_SUBMISSION", key: "cat_problem_submission" },
  { value: "COMPILER", key: "cat_compiler" },
  { value: "ASSESSMENT", key: "cat_assessment" },
  { value: "CERTIFICATE", key: "cat_certificate" },
  { value: "SKILL_PATH", key: "cat_skill_path" },
  { value: "LEADERBOARD", key: "cat_leaderboard" },
  { value: "PROFILE", key: "cat_profile" },
  { value: "PERFORMANCE", key: "cat_performance" },
  { value: "BUG_REPORT", key: "cat_bug_report" },
  { value: "FEATURE_REQUEST", key: "cat_feature_request" },
  { value: "PAYMENT", key: "cat_payment" },
  { value: "UI_ISSUE", key: "cat_ui_issue" },
  { value: "OTHER", key: "cat_other" },
];
const SORTS = [
  { value: "newest", key: "sort_newest" },
  { value: "oldest", key: "sort_oldest" },
  { value: "priority", key: "sort_priority" },
  { value: "updated", key: "sort_recently_updated" },
];

const STATUS_META = {
  OPEN: { key: "status_open", cls: "st-badge-open" },
  PENDING: { key: "status_pending", cls: "st-badge-pending" },
  IN_PROGRESS: { key: "status_in_progress", cls: "st-badge-progress" },
  RESOLVED: { key: "status_resolved", cls: "st-badge-resolved" },
  CLOSED: { key: "status_closed", cls: "st-badge-closed" },
};
const PRIORITY_META = {
  LOW: { key: "priority_low", cls: "st-prio-low" },
  MEDIUM: { key: "priority_medium", cls: "st-prio-medium" },
  HIGH: { key: "priority_high", cls: "st-prio-high" },
  CRITICAL: { key: "priority_critical", cls: "st-prio-critical" },
};

function fmtDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function timeAgo(value, t) {
  if (!value) return "";
  const s = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (s < 60) return t("admin:support.time_just_now");
  if (s < 3600) return t("admin:support.time_mins_ago", { count: Math.floor(s / 60) });
  if (s < 86400) return t("admin:support.time_hours_ago", { count: Math.floor(s / 3600) });
  if (s < 604800) return t("admin:support.time_days_ago", { count: Math.floor(s / 86400) });
  return new Date(value).toLocaleDateString();
}

function StBadge({ status, t }) {
  const meta = STATUS_META[status] || { key: "status_open", cls: "st-badge-muted" };
  return <span className={`st-badge ${meta.cls}`}>{t(`admin:support.${meta.key}`)}</span>;
}

function PrioBadge({ priority, t }) {
  const meta = PRIORITY_META[priority] || { key: "priority_medium", cls: "st-prio-medium" };
  return <span className={`st-prio ${meta.cls}`}>{t(`admin:support.${meta.key}`)}</span>;
}

function categoryLabel(value, t) {
  return t(`admin:support.${CATEGORY_OPTIONS.find((c) => c.value === value)?.key || "cat_other"}`);
}

function AttachmentImages({ attachments, t }) {
  if (!attachments || attachments.length === 0) return null;
  const images = attachments.filter((a) => a.mimeType?.startsWith("image/"));
  const others = attachments.filter((a) => !a.mimeType?.startsWith("image/"));
  return (
    <div className="st-attachments">
      {images.map((a) => (
        <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="st-attach-img">
          <img src={a.url} alt={a.originalName || t("admin:support.attachment_alt")} loading="lazy" />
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

function Bubble({ msg, t }) {
  const isUser = msg.senderRole === "USER";
  return (
    <div className={`st-msg ${isUser ? "st-msg-user" : "st-msg-admin"}`}>
      <div className="st-msg-head">
        <span className="st-msg-author">{msg.senderName || (isUser ? t("admin:support.author_user") : t("admin:support.author_support"))}</span>
        <span className="st-msg-time">{fmtDateTime(msg.createdAt)}</span>
      </div>
      <div className="st-msg-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.body || ""}</ReactMarkdown>
      </div>
      <AttachmentImages attachments={msg.attachments} t={t} />
    </div>
  );
}

function StatTile({ label, value, color }) {
  return (
    <div className={`st-stat ${color || ""}`}>
      <div className="st-stat-value">{value}</div>
      <div className="st-stat-label">{label}</div>
    </div>
  );
}

export default function AdminSupport() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [assigned, setAssigned] = useState("");
  const [sort, setSort] = useState("newest");
  const [admins, setAdmins] = useState([]);
  const [unread, setUnread] = useState(0);
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [drawer, setDrawer] = useState(null); // TicketDto with messages+notes
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [replyFiles, setReplyFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);

  // Resolve the currently-assigned admin ID from the admins list so the
  // assign <select> (whose options carry numeric IDs) always shows the real
  // assignee instead of falling back to "Unassigned".
  const assignedAdminId = useMemo(() => {
    if (!drawer?.assignedAdminName) return "";
    const match = admins.find((a) => a.name === drawer.assignedAdminName || a.email === drawer.assignedAdminName);
    return match ? String(match.id) : "";
  }, [drawer?.assignedAdminName, admins]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (status) params.status = status;
      if (priority) params.priority = priority;
      if (category) params.category = category;
      if (assigned) params.assigned = assigned;
      if (sort) params.sort = sort;
      const [ticketsRes, statsRes, adminsRes, unreadRes] = await Promise.all([
        supportApi.adminTickets(params),
        supportApi.adminStats(),
        supportApi.adminList(),
        supportApi.adminUnreadCount(),
      ]);
      setTickets(ticketsRes.data?.data || []);
      setStats(statsRes.data?.data);
      setAdmins(adminsRes.data?.data || []);
      setUnread(unreadRes.data?.data || 0);
    } catch {
      notify.error(t("admin:support.failed_load_tickets"));
    } finally {
      setLoading(false);
    }
  }, [search, status, priority, category, assigned, sort]);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const openDrawer = async (ticket) => {
    setDrawerLoading(true);
    setDrawer(ticket);
    try {
      const res = await supportApi.adminTicket(ticket.id);
      setDrawer(res.data?.data);
    } catch {
      notify.error(t("admin:support.failed_load_details"));
    } finally {
      setDrawerLoading(false);
    }
  };

  // Global bell navigates here with { openTicketId } — open that ticket directly.
  useEffect(() => {
    const tid = location.state?.openTicketId;
    if (tid) {
      (async () => {
        try {
          const res = await supportApi.adminTickets({ search: tid });
          const found = (res.data?.data || []).find((x) => x.ticketId === tid);
          if (found) openDrawer(found);
        } catch {
          notify.error(t("admin:support.failed_load_details"));
        }
      })();
      navigate(".", { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.openTicketId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [drawer?.messages?.length]);

  const sendReply = async () => {
    if (!replyBody.trim() && replyFiles.length === 0) return notify.error(t("admin:support.reply_or_attach"));
    setSending(true);
    try {
      const res = await supportApi.adminReply(drawer.id, replyBody.trim(), replyFiles);
      setDrawer(res.data?.data);
      setReplyBody("");
      setReplyFiles([]);
      loadTickets();
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin:support.failed_send_reply"));
    } finally {
      setSending(false);
    }
  };

  const addNote = async () => {
    if (!noteBody.trim()) return notify.error(t("admin:support.note_empty"));
    setAddingNote(true);
    try {
      const res = await supportApi.adminNote(drawer.id, noteBody.trim());
      setDrawer(res.data?.data);
      setNoteBody("");
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin:support.failed_add_note"));
    } finally {
      setAddingNote(false);
    }
  };

  const changeStatus = async (newStatus) => {
    if (!newStatus || newStatus === drawer.status) return;
    try {
      const res = await supportApi.adminStatus(drawer.id, newStatus);
      setDrawer(res.data?.data);
      loadTickets();
      notify.success(t("admin:support.ticket_marked", { status: t(`admin:support.status_${newStatus.toLowerCase()}`) }));
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin:support.failed_update_status"));
    }
  };

  const changePriority = async (newPriority) => {
    if (!newPriority || newPriority === drawer.priority) return;
    try {
      const res = await supportApi.adminPriority(drawer.id, newPriority);
      setDrawer(res.data?.data);
      loadTickets();
      notify.success(t("admin:support.priority_updated"));
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin:support.failed_update_priority"));
    }
  };

  const changeAssign = async (adminUserId) => {
    try {
      const res = await supportApi.adminAssign(drawer.id, adminUserId || null);
      setDrawer(res.data?.data);
      loadTickets();
      notify.success(adminUserId ? t("admin:support.ticket_assigned") : t("admin:support.assignment_cleared"));
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin:support.failed_assign"));
    }
  };

  const confirmDelete = async () => {
    try {
      await supportApi.adminDelete(drawer.id);
      notify.success(t("admin:support.ticket_deleted"));
      setShowDelete(false);
      setDrawer(null);
      loadTickets();
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin:support.failed_delete_ticket"));
    }
  };

  const loadNotifs = async () => {
    try {
      const res = await supportApi.adminNotifications();
      setNotifs(res.data?.data || []);
    } catch { /* ignore */ }
  };

  const markNotifsRead = async () => {
    await supportApi.adminMarkRead().catch(() => {});
    setUnread(0);
    setShowNotifs(false);
  };

  const statTiles = useMemo(() => {
    const s = stats || {};
    return [
      { label: t("admin:support.stat_total"), value: s.total ?? 0, color: "st-stat-primary" },
      { label: t("admin:support.status_open"), value: s.open ?? 0, color: "st-stat-info" },
      { label: t("admin:support.status_pending"), value: s.pending ?? 0, color: "st-stat-warning" },
      { label: t("admin:support.status_in_progress"), value: s.inProgress ?? 0, color: "st-stat-accent" },
      { label: t("admin:support.status_resolved"), value: s.resolved ?? 0, color: "st-stat-success" },
      { label: t("admin:support.status_closed"), value: s.closed ?? 0, color: "st-stat-muted" },
      { label: t("admin:support.stat_high_priority"), value: s.highPriority ?? 0, color: "st-stat-danger" },
      { label: t("admin:support.priority_critical"), value: s.critical ?? 0, color: "st-stat-critical" },
      { label: t("admin:support.stat_today"), value: s.today ?? 0, color: "st-stat-secondary" },
    ];
  }, [stats, t]);

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">{t("admin:support.title")}</h1>
        <p className="page-subtitle">{t("admin:support.subtitle")}</p>
      </header>

      {unread > 0 && (
        <button type="button" className="st-notif-strip" onClick={() => { loadNotifs(); setShowNotifs(true); }}>
          {unread > 1
            ? t("admin:support.notif_strip_other", { count: unread })
            : t("admin:support.notif_strip_one", { count: unread })}
        </button>
      )}

      {/* Stats */}
      <div className="st-stats-grid">
        {statTiles.map((t) => (
          <StatTile key={t.label} label={t.label} value={t.value} color={t.color} />
        ))}
      </div>

      {/* Toolbar */}
      <div className="page-toolbar st-admin-toolbar">
        <input
          className="form-control search-input"
          placeholder={t("admin:support.search_placeholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="st-admin-filters">
          <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t("common.all_statuses")}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`admin:support.status_${s.toLowerCase()}`)}</option>)}
          </select>
          <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">{t("admin:support.all_priorities")}</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{t(`admin:support.priority_${p.toLowerCase()}`)}</option>)}
          </select>
          <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{t("common.all_categories")}</option>
            {CATEGORY_OPTIONS.map((c) => <option key={c.value} value={c.value}>{t(`admin:support.${c.key}`)}</option>)}
          </select>
          <select className="form-select" value={assigned} onChange={(e) => setAssigned(e.target.value)}>
            <option value="">{t("admin:support.all_admins")}</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>{a.name || a.email}</option>
            ))}
          </select>
          <select className="form-select" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{t(`admin:support.${s.key}`)}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="page-empty">
          <div className="spinner" />
          <p className="text-muted" style={{ marginTop: 16 }}>{t("admin:support.loading")}</p>
        </div>
      ) : (
        <div className="card st-table-card">
          {tickets.length === 0 ? (
            <div className="st-empty">
              <div className="st-empty-icon">🎫</div>
              <h3>{t("admin:support.empty_title")}</h3>
              <p className="text-muted">{t("admin:support.empty_desc")}</p>
            </div>
          ) : (
            <div className="data-table-scroll">
              <table className="table st-admin-table">
                <thead>
                  <tr>
                    <th>{t("admin:support.col_ticket_id")}</th>
                    <th>{t("common.user")}</th>
                    <th>{t("admin:support.col_category")}</th>
                    <th>{t("admin:support.col_priority")}</th>
                    <th>{t("admin:support.status_label")}</th>
                    <th>{t("admin:support.col_created")}</th>
                    <th>{t("admin:support.col_assigned_to")}</th>
                    <th>{t("common.action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket) => (
                    <tr key={ticket.id} className={ticket.priority === "CRITICAL" ? "st-row-critical" : ""}>
                      <td><code className="st-ticket-id">{ticket.ticketId}</code></td>
                      <td>
                        <strong>{ticket.userEmail}</strong>
                        <br />
                        <small className="text-muted">{t("admin:support.reply_summary", {
                          count: ticket.replyCount ?? 0,
                          role: ticket.lastReplyRole === "ADMIN" ? t("admin:support.role_support") : t("admin:support.role_user"),
                        })}</small>
                      </td>
                      <td>{categoryLabel(ticket.category, t)}</td>
                      <td><PrioBadge priority={ticket.priority} t={t} /></td>
                      <td><StBadge status={ticket.status} t={t} /></td>
                      <td><small>{fmtDateTime(ticket.createdAt)}</small></td>
                      <td>{ticket.assignedAdminName || <span className="text-muted">—</span>}</td>
                      <td>
                        <div className="quick-actions">
                          <button className="btn btn-primary btn-sm" onClick={() => openDrawer(ticket)}>{t("admin:support.btn_view")}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Notifications modal */}
      {showNotifs && (
        <div className="pm-overlay" onClick={() => setShowNotifs(false)}>
          <div className="pm-dialog" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="pm-header">
              <div><div className="pm-kicker">{t("admin:support.inbox")}</div><h2 className="pm-title">{t("admin:support.notifications_title")}</h2></div>
              <button className="pm-close" onClick={() => setShowNotifs(false)}>×</button>
            </div>
            <div className="pm-body">
              {notifs.length === 0 ? (
                <p className="text-muted">{t("admin:support.no_notifications")}</p>
              ) : (
                <div className="st-notif-list">
                  {notifs.map((n) => (
                    <div key={n.id} className={`st-notif ${n.read ? "" : "is-unread"}`}>
                      <div className="st-notif-title">{n.title}</div>
                      <div className="st-notif-body">{n.body}</div>
                      <div className="st-notif-time">{timeAgo(n.createdAt, t)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="pm-footer">
              <button className="btn btn-primary" onClick={markNotifsRead}>{t("admin:support.mark_all_read")}</button>
            </div>
          </div>
        </div>
      )}

      {/* Conversation drawer */}
      {drawer && (
        <div className="pm-overlay st-drawer-overlay" onClick={() => setDrawer(null)}>
          <div className="st-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="st-drawer-head">
              <div>
                <div className="pm-kicker">{categoryLabel(drawer.category, t)} · {drawer.ticketId}</div>
                <h2 className="pm-title">{drawer.title}</h2>
                <div className="st-drawer-meta">
                  <span>👤 {drawer.userEmail}</span>
                  <span>{t("admin:support.created_at", { time: fmtDateTime(drawer.createdAt) })}</span>
                  {drawer.closedAt && <span>{t("admin:support.closed_at", { time: fmtDateTime(drawer.closedAt) })}</span>}
                </div>
              </div>
              <div className="st-drawer-head-right">
                <StBadge status={drawer.status} t={t} />
                <PrioBadge priority={drawer.priority} t={t} />
                <button className="pm-close" onClick={() => setDrawer(null)}>×</button>
              </div>
            </div>

            {/* Controls */}
            <div className="st-drawer-controls">
              <label>
                <span>{t("admin:support.status_label")}</span>
                <select className="form-select form-select-sm" value={drawer.status} onChange={(e) => changeStatus(e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{t(`admin:support.status_${s.toLowerCase()}`)}</option>)}
                </select>
              </label>
              <label>
                <span>{t("admin:support.priority_label")}</span>
                <select className="form-select form-select-sm" value={drawer.priority} onChange={(e) => changePriority(e.target.value)}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{t(`admin:support.priority_${p.toLowerCase()}`)}</option>)}
                </select>
              </label>
              <label>
                <span>{t("admin:support.assigned_admin_label")}</span>
                <select className="form-select form-select-sm" value={assignedAdminId} onChange={(e) => changeAssign(e.target.value || null)}>
                  <option value="">{t("admin:support.unassigned")}</option>
                  {admins.map((a) => (
                    <option key={a.id} value={a.id}>{a.name || a.email}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-danger btn-sm" onClick={() => setShowDelete(true)}>{t("admin:support.delete_title")}</button>
            </div>

            {/* Conversation */}
            <div className="st-drawer-body" ref={scrollRef}>
              {drawerLoading ? (
                <div className="st-conv-loading"><div className="spinner spinner-primary" /></div>
              ) : (
                <>
                  {(drawer.messages || []).map((m) => (
                    <Bubble key={m.id} msg={m} t={t} />
                  ))}
                  {drawer.status === "CLOSED" && (
                    <div className="st-closed-banner">{t("admin:support.ticket_closed")}</div>
                  )}
                </>
              )}
            </div>

            {/* Internal notes */}
            <div className="st-notes">
              <div className="st-notes-head">
                <span>{t("admin:support.internal_notes")}</span>
              </div>
              <div className="st-notes-list">
                {(drawer.notes || []).length === 0 ? (
                  <p className="text-muted st-notes-empty">{t("admin:support.no_internal_notes")}</p>
                ) : (
                  (drawer.notes || []).map((n) => (
                    <div key={n.id} className="st-note">
                      <div className="st-note-head">
                        <strong>{n.adminName}</strong>
                        <span>{timeAgo(n.createdAt, t)}</span>
                      </div>
                      <div className="st-note-body">{n.body}</div>
                    </div>
                  ))
                )}
              </div>
              <div className="st-notes-input">
                <input
                  className="form-control"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addNote()}
                  placeholder={t("admin:support.add_note_placeholder")}
                  disabled={addingNote}
                />
                <button className="btn btn-outline-secondary btn-sm" onClick={addNote} disabled={addingNote || !noteBody.trim()}>
                  {addingNote ? "…" : t("admin:support.add_note")}
                </button>
              </div>
            </div>

            {/* Reply */}
            {drawer.status !== "CLOSED" && (
              <div className="st-drawer-reply">
                <textarea
                  className="form-control"
                  rows={3}
                  value={replyBody}
                  maxLength={3000}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={t("admin:support.reply_placeholder")}
                  disabled={sending}
                />
                <div className="st-conv-input-row">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    hidden
                    onChange={(e) => {
                      const valid = Array.from(e.target.files || []);
                      if (valid.length + replyFiles.length > 5) {
                        notify.error(t("admin:support.max_attachments", { count: 5 }));
                        valid.length = Math.max(0, 5 - replyFiles.length);
                      }
                      setReplyFiles((prev) => [...prev, ...valid].slice(0, 5));
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sending || replyFiles.length >= 5}
                  >
                    📎 {replyFiles.length > 0 ? t("admin:support.attached_count", { count: replyFiles.length }) : t("admin:support.attach")}
                  </button>
                  {replyFiles.length > 0 && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplyFiles([])} disabled={sending}>
                      {t("admin:support.clear_attachments", { count: replyFiles.length })}
                    </button>
                  )}
                  <div className="st-conv-send-wrap">
                    <button className="btn btn-success btn-sm" onClick={() => changeStatus("RESOLVED")} disabled={drawer.status === "RESOLVED"}>
                      {t("admin:support.resolve")}
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={sendReply} disabled={sending}>
                      {sending ? t("admin:support.sending") : t("admin:support.reply_btn")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {showDelete && (
        <div className="pm-overlay" onClick={() => setShowDelete(false)}>
          <div className="pm-dialog" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="pm-header">
              <div><h2 className="pm-title">{t("admin:support.delete_title")}</h2></div>
              <button className="pm-close" onClick={() => setShowDelete(false)}>×</button>
            </div>
            <div className="pm-body">
              <p>{t("admin:support.delete_confirm_before")} <strong>{drawer?.ticketId}</strong>{t("admin:support.delete_confirm_after")}</p>
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowDelete(false)}>{t("common.cancel")}</button>
              <button className="btn btn-danger" onClick={confirmDelete}>{t("admin:support.delete_title")}</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
