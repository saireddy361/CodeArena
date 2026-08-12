import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaBell, FaCheck, FaCalendarAlt } from "react-icons/fa";
import { supportApi } from "../api/supportApi";
import { calendarApi } from "../api/calendarApi";
import { notify } from "../utils/notify";

const POLL_MS = 30000;

const SUPPORT_TYPES = new Set([
  "NEW_REPLY",
  "TICKET_RESOLVED",
  "TICKET_CLOSED",
  "NEW_TICKET",
  "USER_REPLY",
  "CRITICAL_TICKET",
]);

const CALENDAR_TYPES = new Set(["CALENDAR_REMINDER", "CALENDAR_TASK_DUE"]);

const SNOOZE_MINUTES = [5, 15, 30, 60, 1440];

function timeAgo(value, t) {
  if (!value) return "";
  const s = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (s < 60) return t("support:time_just_now");
  if (s < 3600) return t("support:time_mins_ago", { count: Math.floor(s / 60) });
  if (s < 86400) return t("support:time_hours_ago", { count: Math.floor(s / 3600) });
  if (s < 604800) return t("support:time_days_ago", { count: Math.floor(s / 86400) });
  return new Date(value).toLocaleDateString();
}

export default function NotificationBell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef(null);

  const role = localStorage.getItem("role") || "USER";
  const isAdmin = role === "ADMIN";

  const api = isAdmin
    ? {
        list: supportApi.adminNotifications,
        unread: supportApi.adminUnreadCount,
        markRead: supportApi.adminMarkRead,
      }
    : {
        list: supportApi.notifications,
        unread: supportApi.unreadCount,
        markRead: supportApi.markNotificationsRead,
      };

  const refreshUnread = useCallback(async () => {
    try {
      const res = await api.unread();
      setUnread(res.data?.data ?? 0);
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useEffect(() => {
    refreshUnread();
    const id = setInterval(refreshUnread, POLL_MS);
    return () => clearInterval(id);
  }, [refreshUnread]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && notifs.length === 0) {
      setLoading(true);
      try {
        const res = await api.list();
        setNotifs(res.data?.data || []);
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    }
  };

  // Close the panel on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const markAllRead = async () => {
    try {
      await api.markRead();
      setUnread(0);
      setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      /* ignore */
    }
  };

  // Type-based routing: support notifications open the exact ticket;
  // calendar reminders open the calendar; anything else falls back to the
  // role dashboard (extensible for future types).
  const openNotif = (n) => {
    setOpen(false);
    if (SUPPORT_TYPES.has(n.type)) {
      const base = isAdmin ? "/admin/support" : "/support";
      navigate(base, { state: { openTicketId: n.ticketId } });
    } else if (CALENDAR_TYPES.has(n.type)) {
      navigate("/calendar");
    } else {
      navigate(isAdmin ? "/admin" : "/dashboard");
    }
  };

  const isTicket = (n) => SUPPORT_TYPES.has(n.type);
  const isCalendar = (n) => !isAdmin && CALENDAR_TYPES.has(n.type);

  /* Dismiss = mark that single notification as read. */
  const dismissNotif = async (n, e) => {
    e?.stopPropagation();
    setNotifs((prev) => prev.filter((x) => x.id !== n.id));
    try {
      await supportApi.markOneRead(n.id);
      refreshUnread();
    } catch {
      /* ignore */
    }
  };

  /* Complete a calendar reminder straight from the bell. */
  const completeNotif = async (n) => {
    const id = Number(n.ticketId);
    if (!id) return dismissNotif(n);
    setNotifs((prev) => prev.filter((x) => x.id !== n.id));
    try {
      await calendarApi.completeReminder(id);
      await supportApi.markOneRead(n.id);
      notify.success("✅ Reminder completed");
    } catch {
      await supportApi.markOneRead(n.id).catch(() => {});
    }
    refreshUnread();
  };

  /* Snooze a calendar reminder: 5m / 15m / 30m / 1h / tomorrow. */
  const snoozeNotif = async (n, minutes) => {
    const id = Number(n.ticketId);
    setNotifs((prev) => prev.filter((x) => x.id !== n.id));
    try {
      if (id) await calendarApi.snoozeReminder(id, minutes);
      await supportApi.markOneRead(n.id);
      notify.info(`⏰ Snoozed for ${minutes >= 1440 ? "tomorrow" : minutes + " min"}`);
    } catch {
      /* ignore */
    }
    refreshUnread();
  };

  return (
    <div className="notif-bell-wrap" ref={rootRef}>
      <button
        type="button"
        className="notif-bell"
        onClick={toggle}
        aria-label={t("common.notifications")}
        aria-expanded={open}
      >
        <FaBell size={18} />
        {unread > 0 && <span className="notif-bell-badge">{unread > 99 ? "99+" : unread}</span>}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel-head">
            <strong>{t("common.notifications")}</strong>
            {notifs.some((n) => !n.read) && (
              <button type="button" className="notif-mark-read" onClick={markAllRead}>
                {t("common.mark_all_read")}
              </button>
            )}
          </div>
          <div className="notif-panel-list">
            {loading ? (
              <div className="spinner spinner-primary notif-spinner" />
            ) : notifs.length === 0 ? (
              <div className="notif-empty">
                <div className="notif-empty-title">{t("common.notif_empty_title")}</div>
                <div className="notif-empty-desc">{t("common.notif_empty_desc")}</div>
              </div>
            ) : (
              notifs.map((n) => (
                <div key={n.id} className={`notif-item ${n.read ? "" : "is-unread"}`}>
                  <div className="notif-item-title">{n.title}</div>
                  {n.body && <div className="notif-item-body">{n.body}</div>}
                  <div className="notif-item-foot">
                    <span className="notif-item-time">{timeAgo(n.createdAt, t)}</span>
                    {isTicket(n) && n.ticketId && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => openNotif(n)}>
                        {t("common.open_ticket")}
                      </button>
                    )}
                  </div>
                  {isCalendar(n) && (
                    <div className="notif-cal-actions">
                      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => openNotif(n)}>
                        <FaCalendarAlt /> {t("common.open")}
                      </button>
                      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => completeNotif(n)}>
                        <FaCheck /> {t("common.mark_complete")}
                      </button>
                      <select
                        className="notif-snooze-select"
                        aria-label={t("common.snooze")}
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) snoozeNotif(n, Number(e.target.value));
                          e.target.value = "";
                        }}
                      >
                        <option value="" disabled>
                          {t("common.snooze")}…
                        </option>
                        {SNOOZE_MINUTES.map((m) => (
                          <option key={m} value={m}>
                            {m >= 1440 ? t("common.snooze_tomorrow") : m < 60 ? `${m} ${t("common.min")}` : `${m / 60} ${t("common.hour")}`}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => dismissNotif(n, e)}>
                        {t("common.dismiss")}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
