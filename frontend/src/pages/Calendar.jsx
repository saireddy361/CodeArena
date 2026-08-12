import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FaChevronLeft,
  FaChevronRight,
  FaPlus,
  FaSearch,
  FaDownload,
  FaUpload,
  FaStickyNote,
  FaBullseye,
  FaTimes,
  FaTrash,
  FaCheck,
  FaCalendarAlt,
  FaPencilAlt,
  FaClock,
  FaListUl,
  FaTh,
} from "react-icons/fa";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { calendarApi, EVENT_COLORS } from "../api/calendarApi";
import api from "../api/axios";
import { notify } from "../utils/notify";
import "../styles/calendar.css";

/* ------------------------------------------------------------------ *
 *  Date helpers — all dates are treated as LOCAL (backend sends local
 *  ISO strings without a zone, so `new Date("2026-08-08T20:00:00")`
 *  parses as local time in every browser).
 * ------------------------------------------------------------------ */
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const parseIso = (s) => (s ? new Date(s) : null);

const FILTER_KEY = (f) =>
  f === "ALL" || f === "COMPLETED"
    ? `calendar:filter_${f.toLowerCase()}`
    : `calendar:filter_${f.toLowerCase()}s`;

function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

function taskAt(task) {
  if (task.dueTime) {
    const [h, m] = task.dueTime.split(":").map(Number);
    const d = new Date(`${task.dueDate}T00:00:00`);
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
  }
  return new Date(`${task.dueDate}T00:00:00`);
}

function prettyTime(d) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function kindLabel(kind) {
  return (kind || "OTHER").toLowerCase();
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* Minimal .ics parser — reads SUMMARY / DTSTART / DTEND VEVENT blocks. */
function parseIcs(text) {
  const events = [];
  const blocks = text.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || [];
  for (const block of blocks) {
    const get = (key) => {
      const m = block.match(new RegExp(`${key}[:;][^\\r\\n]*`));
      return m ? m[0].replace(/^[^:]*:/, "").trim() : null;
    };
    const summary = get("SUMMARY");
    const dtstart = get("DTSTART");
    if (!summary || !dtstart) continue;
    const toLocal = (v) => {
      const s = v.replace(/Z$/, "").replace(/T(\d{4})(\d{2})?$/, "T$1:$2:00");
      let out = s;
      if (s.length === 8) out = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T00:00:00`;
      else if (s.length >= 15) {
        out = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15) || "00"}`;
      }
      return out;
    };
    events.push({
      title: summary.replace(/\\,/g, ",").replace(/\\n/g, " ").replace(/\\;/g, ";"),
      startsAt: toLocal(dtstart),
      endsAt: get("DTEND") ? toLocal(get("DTEND")) : null,
      eventType: "OTHER",
    });
  }
  return events;
}

/* ------------------------------------------------------------------ *
 *  Small building blocks
 * ------------------------------------------------------------------ */
function Chip({ color, title, time, done, onClick }) {
  return (
    <button
      type="button"
      className={`cal-chip ${done ? "is-done" : ""}`}
      style={{ "--chip": color }}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      title={title}
    >
      {time ? <span className="cal-chip-time">{time}</span> : <span className="cal-chip-all-day" />}
      <span className="cal-chip-title">{title}</span>
    </button>
  );
}

function CountPill({ color, count, label }) {
  if (!count) return null;
  return (
    <span className="cal-count-pill" style={{ "--pill": color }} title={label}>
      <i />
      {count}
    </span>
  );
}

function ModalShell({ title, onClose, children, wide }) {
  return (
    <div className="cal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`cal-modal ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="cal-modal-head">
          <h3>{title}</h3>
          <button type="button" className="cal-icon-btn" onClick={onClose} aria-label="Close">
            <FaTimes />
          </button>
        </header>
        <div className="cal-modal-body">{children}</div>
      </div>
    </div>
  );
}

const FIELD = (cls = "form-control") => cls;

function Select({ value, onChange, children, label }) {
  return (
    <label className="cal-field">
      <span className="cal-label">{label}</span>
      <select className="form-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  );
}

/* ------------------------------------------------------------------ *
 *  Modals
 * ------------------------------------------------------------------ */
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const CATEGORIES = ["CODING", "ASSESSMENT", "INTERVIEW", "CERTIFICATION", "CONTEST", "PERSONAL", "CUSTOM"];
const REPEATS = ["NEVER", "DAILY", "WEEKLY", "MONTHLY", "CUSTOM"];
const REMINDER_OFFSETS = [0, 5, 15, 30, 60, 120, 1440];
const EVENT_TYPES = ["TASK", "REMINDER", "ASSESSMENT", "CONTEST", "CERTIFICATE", "GOAL", "INTERVIEW", "OTHER"];
const TIMEZONES = [
  "",
  "Asia/Kolkata",
  "Asia/Karachi",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Asia/Dubai",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "UTC",
];

function TaskModal({ initial, date, onSave, onClose }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => ({
    title: initial?.title || "",
    description: initial?.description || "",
    priority: initial?.priority || "MEDIUM",
    category: initial?.category || "CODING",
    dueDate: initial?.dueDate || iso(date),
    dueTime: initial?.dueTime || "",
    repeatRule: initial?.repeatRule || "NEVER",
    color: initial?.color || EVENT_COLORS.TASK,
    reminderMinutes: initial?.reminderMinutes || 0,
  }));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.title.trim()) {
      notify.error(t("calendar:task_title", { defaultValue: "Task title" }) + " required");
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      reminderMinutes: form.reminderMinutes || null,
      dueTime: form.dueTime || null,
    });
  };

  return (
    <ModalShell title={initial ? t("calendar:edit") : t("calendar:new_task")} onClose={onClose}>
      <div className="cal-form">
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:task_title")}</span>
          <input
            className={FIELD()}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t("calendar:task_title_placeholder")}
            autoFocus
          />
        </label>
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:description")}</span>
          <textarea
            className={FIELD()}
            rows={2}
            value={form.description || ""}
            onChange={(e) => set("description", e.target.value)}
            placeholder={t("calendar:description_placeholder")}
          />
        </label>
        <Select label={t("calendar:priority")} value={form.priority} onChange={(v) => set("priority", v)}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {t(`calendar:priority_${p.toLowerCase()}`)}
            </option>
          ))}
        </Select>
        <Select label={t("calendar:category")} value={form.category} onChange={(v) => set("category", v)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`calendar:cat_${c.toLowerCase()}`)}
            </option>
          ))}
        </Select>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:due_date")}</span>
          <input type="date" className={FIELD()} value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:due_time")}</span>
          <input
            type="time"
            className={FIELD()}
            value={form.dueTime || ""}
            onChange={(e) => set("dueTime", e.target.value)}
          />
        </label>
        <Select label={t("calendar:repeat")} value={form.repeatRule} onChange={(v) => set("repeatRule", v)}>
          {REPEATS.map((r) => (
            <option key={r} value={r}>
              {t(`calendar:repeat_${r.toLowerCase()}`)}
            </option>
          ))}
        </Select>
        <Select
          label={t("calendar:reminder")}
          value={form.reminderMinutes || 0}
          onChange={(v) => set("reminderMinutes", Number(v))}
        >
          <option value={0}>{t("calendar:no_reminder")}</option>
          {REMINDER_OFFSETS.filter((n) => n > 0).map((n) => (
            <option key={n} value={n}>
              {t("calendar:reminder_before", { count: n })}
            </option>
          ))}
        </Select>
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:color")}</span>
          <div className="cal-swatches">
            {Object.values(EVENT_COLORS).map((c) => (
              <button
                key={c}
                type="button"
                className={`cal-swatch ${form.color === c ? "is-active" : ""}`}
                style={{ background: c }}
                onClick={() => set("color", c)}
                aria-label={c}
              />
            ))}
          </div>
        </label>
      </div>
      <footer className="cal-modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("calendar:cancel")}
        </button>
        <button type="button" className="btn btn-primary" onClick={save}>
          {t("calendar:save")}
        </button>
      </footer>
    </ModalShell>
  );
}

function ReminderModal({ initial, date, onSave, onClose }) {
  const { t } = useTranslation();
  const now = new Date();
  const defaultAt = initial?.reminderAt
    ? new Date(initial.reminderAt)
    : new Date(date.getFullYear(), date.getMonth(), date.getDate(), now.getHours() + 1, 0);
  const [title, setTitle] = useState(initial?.title || "");
  const [dateStr, setDateStr] = useState(initial?.reminderAt ? initial.reminderAt.slice(0, 10) : iso(date));
  const [timeStr, setTimeStr] = useState(
    initial?.reminderAt
      ? initial.reminderAt.slice(11, 16)
      : `${pad(defaultAt.getHours())}:${pad(defaultAt.getMinutes())}`,
  );
  const [tz, setTz] = useState(initial?.timezone || "");

  const save = () => {
    if (!title.trim()) {
      notify.error(t("calendar:reminder_title", { defaultValue: "Reminder title" }) + " required");
      return;
    }
    onSave({
      title: title.trim(),
      reminderAt: `${dateStr}T${timeStr || "09:00"}:00`,
      timezone: tz,
    });
  };

  return (
    <ModalShell title={initial ? t("calendar:edit") : t("calendar:new_reminder")} onClose={onClose}>
      <div className="cal-form">
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:reminder_title")}</span>
          <input
            className={FIELD()}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("calendar:reminder_title_placeholder")}
            autoFocus
          />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:due_date")}</span>
          <input type="date" className={FIELD()} value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:due_time")}</span>
          <input type="time" className={FIELD()} value={timeStr} onChange={(e) => setTimeStr(e.target.value)} />
        </label>
        <Select label={t("calendar:timezone")} value={tz} onChange={setTz}>
          {TIMEZONES.map((z) => (
            <option key={z} value={z}>
              {z || t("calendar:browser_default", { defaultValue: "Browser default" })}
            </option>
          ))}
        </Select>
      </div>
      <footer className="cal-modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("calendar:cancel")}
        </button>
        <button type="button" className="btn btn-primary" onClick={save}>
          {t("calendar:save")}
        </button>
      </footer>
    </ModalShell>
  );
}

function GoalModal({ initial, onSave, onClose }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => ({
    title: initial?.title || "",
    description: initial?.description || "",
    metric: initial?.metric || "CUSTOM",
    targetValue: initial?.targetValue ?? "",
    unit: initial?.unit || "",
    color: initial?.color || EVENT_COLORS.GOAL,
  }));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const save = () => {
    if (!form.title.trim() || !form.targetValue || Number(form.targetValue) <= 0) {
      notify.error(t("calendar:goal_title", { defaultValue: "Goal title" }) + " / target required");
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      targetValue: Number(form.targetValue),
      unit: form.unit || (form.metric === "PROBLEMS" ? "problems" : form.metric === "XP" ? "XP" : ""),
    });
  };

  return (
    <ModalShell title={initial ? t("calendar:edit") : t("calendar:new_goal")} onClose={onClose}>
      <div className="cal-form">
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:goal_title")}</span>
          <input
            className={FIELD()}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t("calendar:goal_title_placeholder")}
            autoFocus
          />
        </label>
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:description")}</span>
          <textarea
            className={FIELD()}
            rows={2}
            value={form.description || ""}
            onChange={(e) => set("description", e.target.value)}
          />
        </label>
        <Select label={t("calendar:goal_metric")} value={form.metric} onChange={(v) => set("metric", v)}>
          {["PROBLEMS", "XP", "CERTIFICATES", "CUSTOM"].map((m) => (
            <option key={m} value={m}>
              {t(`calendar:metric_${m.toLowerCase()}`)}
            </option>
          ))}
        </Select>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:goal_target")}</span>
          <input
            type="number"
            min="1"
            className={FIELD()}
            value={form.targetValue}
            onChange={(e) => set("targetValue", e.target.value)}
          />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:goal_unit")}</span>
          <input
            className={FIELD()}
            value={form.unit}
            onChange={(e) => set("unit", e.target.value)}
            placeholder={t("calendar:goal_unit_placeholder")}
          />
        </label>
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:color")}</span>
          <div className="cal-swatches">
            {Object.values(EVENT_COLORS).map((c) => (
              <button
                key={c}
                type="button"
                className={`cal-swatch ${form.color === c ? "is-active" : ""}`}
                style={{ background: c }}
                onClick={() => set("color", c)}
              />
            ))}
          </div>
        </label>
      </div>
      <footer className="cal-modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("calendar:cancel")}
        </button>
        <button type="button" className="btn btn-primary" onClick={save}>
          {t("calendar:save")}
        </button>
      </footer>
    </ModalShell>
  );
}

function EventModal({ initial, date, onSave, onClose, onDelete }) {
  const { t } = useTranslation();
  const now = new Date();
  const [form, setForm] = useState(() => ({
    title: initial?.title || "",
    eventType: initial?.eventType || "OTHER",
    startsAt: initial?.startsAt || `${iso(date)}T${pad(now.getHours())}:00:00`,
    endsAt: initial?.endsAt || "",
    location: initial?.location || "",
    color: initial?.color || EVENT_COLORS.OTHER,
    completed: initial?.completed || false,
  }));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const save = () => {
    if (!form.title.trim()) {
      notify.error(t("calendar:task_title", { defaultValue: "Event title" }) + " required");
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      endsAt: form.endsAt || null,
      color: EVENT_COLORS[form.eventType] || form.color,
    });
  };

  return (
    <ModalShell title={initial ? t("calendar:edit") : t("calendar:new_event")} onClose={onClose}>
      <div className="cal-form">
        <label className="cal-field cal-span-2">
          <span className="cal-label">{t("calendar:task_title")}</span>
          <input
            className={FIELD()}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t("calendar:event_title_placeholder", { defaultValue: "e.g. Mock interview" })}
            autoFocus
          />
        </label>
        <Select label={t("calendar:event_type_label")} value={form.eventType} onChange={(v) => set("eventType", v)}>
          {EVENT_TYPES.map((et) => (
            <option key={et} value={et}>
              {t(`calendar:filter_${kindLabel(et)}s`, { defaultValue: et })}
            </option>
          ))}
        </Select>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:color")}</span>
          <input type="color" className="cal-color-input" value={form.color} onChange={(e) => set("color", e.target.value)} />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:due_date")}</span>
          <input type="date" className={FIELD()} value={form.startsAt.slice(0, 10)} onChange={(e) => set("startsAt", `${e.target.value}T${form.startsAt.slice(11)}`)} />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:due_time")}</span>
          <input type="time" className={FIELD()} value={form.startsAt.slice(11, 16)} onChange={(e) => set("startsAt", `${form.startsAt.slice(0, 11)}${e.target.value}:00`)} />
        </label>
        <label className="cal-field">
          <span className="cal-label">{t("calendar:location", { defaultValue: "Location" })}</span>
          <input className={FIELD()} value={form.location || ""} onChange={(e) => set("location", e.target.value)} />
        </label>
      </div>
      <footer className="cal-modal-foot">
        {onDelete && (
          <button type="button" className="btn btn-danger" style={{ marginRight: "auto" }} onClick={onDelete}>
            <FaTrash /> {t("calendar:delete")}
          </button>
        )}
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("calendar:cancel")}
        </button>
        <button type="button" className="btn btn-primary" onClick={save}>
          {t("calendar:save")}
        </button>
      </footer>
    </ModalShell>
  );
}

/* ------------------------------------------------------------------ *
 *  Day Planner drawer
 * ------------------------------------------------------------------ */
function Timeline({ items }) {
  const hours = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 → 22:00
  const timed = items.filter((i) => i.at && (i.at.getHours() !== 0 || i.at.getMinutes() !== 0));
  const allDay = items.filter((i) => !i.at || (i.at.getHours() === 0 && i.at.getMinutes() === 0));

  return (
    <div className="cal-timeline">
      {allDay.map((it, idx) => (
        <div key={`ad-${idx}`} className="cal-timeline-all">
          <span className="cal-timeline-time">{it.allDayLabel || "All day"}</span>
          <Chip color={it.color || EVENT_COLORS[it.eventType] || EVENT_COLORS.TASK} title={it.title} onClick={it.onClick} />
        </div>
      ))}
      {hours.map((h) => {
        const slot = timed.filter((i) => i.at.getHours() === h);
        return (
          <div key={h} className="cal-timeline-row">
            <span className="cal-timeline-time">{String(h).padStart(2, "0")}:00</span>
            <div className="cal-timeline-cell">
              {slot.map((it, idx) => (
                <Chip
                  key={`${it.id || it.refId}-${idx}`}
                  color={it.color || EVENT_COLORS[it.eventType] || EVENT_COLORS.TASK}
                  title={it.title}
                  time={prettyTime(it.at)}
                  done={it.completed}
                  onClick={it.onClick}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DayDrawer({ day, data, noteDraft, setNoteDraft, onSaveNote, onEditTask, onToggleTask, onDeleteTask, onEditReminder, onCompleteReminder, onDeleteReminder, onEditEvent, onSnoozeReminder, onClose, onAdd }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState("timeline");
  const key = iso(day);

  const dayItems = () => {
    const out = [];
    (data?.tasks || [])
      .filter((x) => x.dueDate === key)
      .forEach((x) =>
        out.push({
          ...x,
          kind: "TASK",
          eventType: "TASK",
          color: x.color,
          at: taskAt(x),
          allDayLabel: t("calendar:all_day"),
          onClick: () => onEditTask(x),
        }),
      );
    (data?.reminders || [])
      .filter((x) => (x.reminderAt || "").slice(0, 10) === key)
      .forEach((x) =>
        out.push({
          ...x,
          kind: "REMINDER",
          eventType: "REMINDER",
          color: EVENT_COLORS.REMINDER,
          at: new Date(x.reminderAt),
          onClick: () => onEditReminder(x),
        }),
      );
    (data?.events || [])
      .filter((x) => (x.startsAt || "").slice(0, 10) === key)
      .forEach((x) =>
        out.push({
          ...x,
          eventType: x.eventType || "OTHER",
          color: x.color || EVENT_COLORS[x.eventType] || EVENT_COLORS.OTHER,
          at: new Date(x.startsAt),
          onClick: () => onEditEvent(x),
        }),
      );
    return out.sort((a, b) => a.at - b.at);
  };

  const items = dayItems();
  const dayTasks = (data?.tasks || []).filter((x) => x.dueDate === key);
  const dayReminders = (data?.reminders || []).filter((x) => (x.reminderAt || "").slice(0, 10) === key);

  return (
    <>
      <div className="cal-drawer-backdrop" onClick={onClose} />
      <aside className="cal-drawer" role="dialog" aria-label={t("calendar:day_planner")}>
        <header className="cal-drawer-head">
          <div>
            <span className="cal-drawer-kicker">
              {day.toLocaleDateString(undefined, { weekday: "long" })}
            </span>
            <h2>{day.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</h2>
          </div>
          <div className="cal-drawer-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onAdd("task", day)}>
              <FaPlus /> {t("calendar:new_task")}
            </button>
            <button type="button" className="cal-icon-btn" onClick={onClose} aria-label="Close">
              <FaTimes />
            </button>
          </div>
        </header>

        <div className="cal-tabs">
          {["timeline", "tasks", "reminders", "notes"].map((tb) => (
            <button
              key={tb}
              type="button"
              className={`cal-tab ${tab === tb ? "is-active" : ""}`}
              onClick={() => setTab(tb)}
            >
              {t(`calendar:${tb === "timeline" ? "timeline" : tb === "notes" ? "notes" : tb}`)}
            </button>
          ))}
        </div>

        <div className="cal-drawer-body">
          {tab === "timeline" && (
            <>
              <Timeline items={items} />
              {items.length === 0 && (
                <p className="cal-empty-hint">{t("calendar:no_tasks")}</p>
              )}
            </>
          )}

          {tab === "tasks" && (
            <div className="cal-list">
              {dayTasks.length === 0 && <p className="cal-empty-hint">{t("calendar:no_tasks")}</p>}
              {dayTasks.map((task) => (
                <div key={task.id} className={`cal-list-row ${task.completed ? "is-done" : ""}`}>
                  <button
                    type="button"
                    className={`cal-check ${task.completed ? "is-checked" : ""}`}
                    onClick={() => onToggleTask(task)}
                    aria-label={t("calendar:complete")}
                  >
                    {task.completed && <FaCheck />}
                  </button>
                  <div className="cal-list-main" onClick={() => onEditTask(task)}>
                    <strong>{task.title}</strong>
                    <span>
                      {task.dueTime || t("calendar:all_day")} · {t(`calendar:priority_${(task.priority || "medium").toLowerCase()}`)} ·{" "}
                      {t(`calendar:cat_${(task.category || "coding").toLowerCase()}`)}
                    </span>
                  </div>
                  <button type="button" className="cal-icon-btn cal-danger" onClick={() => onDeleteTask(task)} aria-label={t("calendar:delete")}>
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "reminders" && (
            <div className="cal-list">
              {dayReminders.length === 0 && <p className="cal-empty-hint">{t("calendar:no_reminders")}</p>}
              {dayReminders.map((r) => (
                <div key={r.id} className={`cal-list-row ${r.completed ? "is-done" : ""}`}>
                  <button
                    type="button"
                    className={`cal-check ${r.completed ? "is-checked" : ""}`}
                    onClick={() => onCompleteReminder(r)}
                    aria-label={t("calendar:complete")}
                  >
                    {r.completed && <FaCheck />}
                  </button>
                  <div className="cal-list-main" onClick={() => onEditReminder(r)}>
                    <strong>{r.title}</strong>
                    <span>{prettyTime(new Date(r.reminderAt))}</span>
                  </div>
                  <button type="button" className="cal-icon-btn" title={t("calendar:snooze")} onClick={() => onSnoozeReminder(r, 15)}>
                    <FaClock />
                  </button>
                  <button type="button" className="cal-icon-btn cal-danger" onClick={() => onDeleteReminder(r)} aria-label={t("calendar:delete")}>
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "notes" && (
            <div className="cal-notes">
              <textarea
                className="form-control cal-notes-input"
                rows={8}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={t("calendar:note_placeholder")}
              />
              <button type="button" className="btn btn-primary" onClick={() => onSaveNote()}>
                <FaStickyNote /> {t("calendar:note_saved")}
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

/* ------------------------------------------------------------------ *
 *  Main page
 * ------------------------------------------------------------------ */
const EMPTY = { tasks: [], reminders: [], events: [], goals: [], notes: {} };

export default function Calendar() {
  const { t, i18n } = useTranslation();
  const [viewDate, setViewDate] = useState(startOfMonth(new Date()));
  const [view, setView] = useState("month");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState({});
  const [upcoming, setUpcoming] = useState([]);
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [modal, setModal] = useState(null); // {type, item?, day?}
  const [deleting, setDeleting] = useState(null);
  const searchTimer = useRef(null);

  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(i18n.language || "en", { weekday: "short" });
    const base = new Date(2024, 0, 7); // a Sunday
    return Array.from({ length: 7 }, (_, i) => fmt.format(addDays(base, i)));
  }, [i18n.language]);

  const grid = useMemo(
    () => monthGrid(viewDate.getFullYear(), viewDate.getMonth()),
    [viewDate],
  );
  const range = useMemo(() => ({ from: grid[0], to: grid[grid.length - 1] }), [grid]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, upcomingRes, activityRes] = await Promise.all([
        calendarApi.summary(iso(range.from), iso(range.to)),
        calendarApi.upcoming(12),
        api
          .get("/profile/activity", { params: { year: viewDate.getFullYear() } })
          .catch(() => ({ data: { data: [] } })),
      ]);
      setData(summaryRes.data?.data || EMPTY);
      setUpcoming(upcomingRes.data?.data || []);
      const s = {};
      (activityRes.data?.data || []).forEach((a) => {
        s[a.date] = a.submissions ?? a.solved ?? 0;
      });
      setSessions(s);
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to load calendar");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to, viewDate.getFullYear()]);

  useEffect(() => {
    load();
  }, [load]);

  /* ---------------- navigation ---------------- */
  const goPrev = () => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const goNext = () => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const goToday = () => {
    const now = new Date();
    setViewDate(startOfMonth(now));
    openDay(now);
  };

  /* ---------------- day drawer ---------------- */
  const openDay = (day) => {
    setSelectedDay(day);
    const n = (data?.notes || {})[iso(day)];
    setNoteDraft(n || "");
    setDrawerOpen(true);
  };

  const saveNote = async () => {
    try {
      await calendarApi.saveNote(iso(selectedDay), noteDraft);
      setData((d) => ({ ...d, notes: { ...d.notes, [iso(selectedDay)]: noteDraft } }));
      notify.success(t("calendar:note_saved"));
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to save note");
    }
  };

  /* ---------------- CRUD actions ---------------- */
  const afterMutate = async (message) => {
    if (message) notify.success(message);
    setModal(null);
    await load();
  };

  const saveTask = async (payload) => {
    try {
      if (modal.item?.id) await calendarApi.updateTask(modal.item.id, payload);
      else await calendarApi.createTask(payload);
      await afterMutate(t("calendar:task_created"));
      if (drawerOpen) setNoteDraft((data?.notes || {})[iso(selectedDay)] || "");
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to save task");
    }
  };

  const toggleTask = async (task) => {
    try {
      await calendarApi.toggleTask(task.id, !task.completed);
      await load();
    } catch {
      notify.error("Failed to update task");
    }
  };

  const deleteTask = async (task) => {
    setDeleting({ kind: "task", id: task.id, title: task.title });
  };

  const saveReminder = async (payload) => {
    try {
      if (modal.item?.id) await calendarApi.updateReminder(modal.item.id, payload);
      else await calendarApi.createReminder(payload);
      await afterMutate(t("calendar:reminder_created"));
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to save reminder");
    }
  };

  const completeReminder = async (r) => {
    try {
      await calendarApi.completeReminder(r.id);
      await load();
    } catch {
      /* ignore */
    }
  };

  const snoozeReminder = async (r, minutes) => {
    try {
      await calendarApi.snoozeReminder(r.id, minutes);
      await load();
      notify.info(t("calendar:snoozed", { defaultValue: "Reminder snoozed" }));
    } catch {
      /* ignore */
    }
  };

  const deleteReminder = async (r) => {
    setDeleting({ kind: "reminder", id: r.id, title: r.title });
  };

  const saveGoal = async (payload) => {
    try {
      if (modal.item?.id) await calendarApi.updateGoal(modal.item.id, payload);
      else await calendarApi.createGoal(payload);
      await afterMutate(t("calendar:goal_created"));
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to save goal");
    }
  };

  const addGoalProgress = async (g, delta) => {
    try {
      await calendarApi.goalProgress(g.id, delta);
      await load();
    } catch {
      /* ignore */
    }
  };

  const deleteGoal = async (g) => {
    try {
      await calendarApi.deleteGoal(g.id);
      setModal(null);
      await load();
      notify.success(t("calendar:deleted_success"));
    } catch {
      /* ignore */
    }
  };

  const saveEvent = async (payload) => {
    try {
      if (modal.item?.id) await calendarApi.updateEvent(modal.item.id, payload);
      else await calendarApi.createEvent(payload);
      await afterMutate(t("calendar:event_created"));
    } catch (e) {
      notify.error(e.response?.data?.message || "Failed to save event");
    }
  };

  const deleteEvent = async (ev) => {
    try {
      await calendarApi.deleteEvent(ev.id);
      setModal(null);
      await load();
      notify.success(t("calendar:deleted_success"));
    } catch {
      /* ignore */
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      if (deleting.kind === "task") await calendarApi.deleteTask(deleting.id);
      else if (deleting.kind === "reminder") await calendarApi.deleteReminder(deleting.id);
      await load();
      notify.success(t("calendar:deleted_success"));
    } catch {
      /* ignore */
    }
    setDeleting(null);
  };

  /* ---------------- search ---------------- */
  useEffect(() => {
    if (!search.trim()) {
      setSearchResults(null);
      return;
    }
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await calendarApi.search(search.trim());
        setSearchResults(res.data?.data || []);
      } catch {
        setSearchResults([]);
      }
    }, 250);
    return () => clearTimeout(searchTimer.current);
  }, [search]);

  /* ---------------- export / import ---------------- */
  const doExport = async (format) => {
    try {
      const blob = format === "csv" ? await calendarApi.exportCsv() : await calendarApi.exportIcs();
      downloadBlob(blob, format === "csv" ? "codearena-calendar.csv" : "codearena-calendar.ics");
    } catch {
      notify.error("Export failed");
    }
  };

  const onImportFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const events = parseIcs(String(reader.result || ""));
        if (events.length === 0) {
          notify.warning("No events found in that file");
          return;
        }
        const res = await calendarApi.importEvents(events);
        notify.success(t("calendar:import_success", { count: res.data?.data || events.length }));
        await load();
      } catch {
        notify.error("Import failed — unsupported file");
      }
    };
    reader.readAsText(file);
  };

  /* ---------------- day cell data ---------------- */
  const dayItems = (day) => {
    const key = iso(day);
    const out = [];
    (data?.tasks || [])
      .filter((x) => x.dueDate === key)
      .forEach((x) => out.push({ ...x, eventType: "TASK", color: x.color, at: taskAt(x) }));
    (data?.reminders || [])
      .filter((x) => (x.reminderAt || "").slice(0, 10) === key)
      .forEach((x) =>
        out.push({ ...x, eventType: "REMINDER", color: EVENT_COLORS.REMINDER, at: new Date(x.reminderAt) }),
      );
    (data?.events || [])
      .filter((x) => (x.startsAt || "").slice(0, 10) === key)
      .forEach((x) =>
        out.push({
          ...x,
          eventType: x.eventType || "OTHER",
          color: x.color || EVENT_COLORS[x.eventType] || EVENT_COLORS.OTHER,
          at: new Date(x.startsAt),
        }),
      );
    return out.sort((a, b) => a.at - b.at);
  };

  const applyFilter = (items) => {
    if (filter === "ALL") return items;
    if (filter === "COMPLETED") return items.filter((i) => i.completed);
    return items.filter((i) => i.eventType === filter);
  };

  const visibleCounts = (day) => {
    const key = iso(day);
    return {
      tasks: (data?.tasks || []).filter((x) => x.dueDate === key && !x.completed).length,
      reminders: (data?.reminders || []).filter((x) => (x.reminderAt || "").slice(0, 10) === key && !x.completed).length,
      assessments: (data?.events || []).filter((x) => (x.startsAt || "").slice(0, 10) === key && x.eventType === "ASSESSMENT").length,
      certificates: (data?.events || []).filter((x) => (x.startsAt || "").slice(0, 10) === key && x.eventType === "CERTIFICATE").length,
      contests: (data?.events || []).filter((x) => (x.startsAt || "").slice(0, 10) === key && x.eventType === "CONTEST").length,
      sessions: sessions[key] || 0,
    };
  };

  const today = new Date();
  const monthLabel = viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const renderModal = () => {
    if (!modal) return null;
    const { type, item, day } = modal;
    const dayRef = day || selectedDay || new Date();
    if (type === "task") return <TaskModal initial={item} date={dayRef} onSave={saveTask} onClose={() => setModal(null)} />;
    if (type === "reminder")
      return <ReminderModal initial={item} date={dayRef} onSave={saveReminder} onClose={() => setModal(null)} />;
    if (type === "goal") return <GoalModal initial={item} onSave={saveGoal} onClose={() => setModal(null)} />;
    if (type === "event")
      return (
        <EventModal
          initial={item}
          date={dayRef}
          onSave={saveEvent}
          onClose={() => setModal(null)}
          onDelete={item ? () => deleteEvent(item) : null}
        />
      );
    return null;
  };

  /* ---------------- agenda view ---------------- */
  const agendaDays = useMemo(() => {
    const seen = new Set();
    const days = [];
    grid.forEach((d) => {
      const key = iso(d);
      if (seen.has(key)) return;
      seen.add(key);
      const items = dayItems(d);
      if (items.length > 0) days.push({ day: d, items });
    });
    return days;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, data, filter]);

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content calendar-page">
          <header className="page-header">
            <h1 className="page-title">{t("calendar:title")}</h1>
            <p className="page-subtitle">{t("calendar:subtitle")}</p>
          </header>

          {/* Toolbar */}
          <div className="cal-toolbar">
            <div className="cal-toolbar-nav">
              <button type="button" className="cal-icon-btn" onClick={goPrev} aria-label={t("calendar:prev_month")}>
                <FaChevronLeft />
              </button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={goToday}>
                {t("calendar:today")}
              </button>
              <button type="button" className="cal-icon-btn" onClick={goNext} aria-label={t("calendar:next_month")}>
                <FaChevronRight />
              </button>
              <h2 className="cal-month-label">{monthLabel}</h2>
              <select
                className="form-select form-select-sm cal-jump"
                aria-label={t("calendar:jump_month")}
                value={viewDate.getMonth()}
                onChange={(e) => setViewDate((d) => new Date(d.getFullYear(), Number(e.target.value), 1))}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i}>
                    {new Date(2000, i, 1).toLocaleDateString(undefined, { month: "long" })}
                  </option>
                ))}
              </select>
              <select
                className="form-select form-select-sm cal-jump"
                aria-label={t("calendar:jump_year")}
                value={viewDate.getFullYear()}
                onChange={(e) => setViewDate((d) => new Date(Number(e.target.value), d.getMonth(), 1))}
              >
                {Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="cal-toolbar-actions">
              <div className="cal-view-toggle">
                <button
                  type="button"
                  className={view === "month" ? "is-active" : ""}
                  onClick={() => setView("month")}
                  aria-label={t("calendar:month")}
                >
                  <FaTh />
                </button>
                <button
                  type="button"
                  className={view === "agenda" ? "is-active" : ""}
                  onClick={() => setView("agenda")}
                  aria-label={t("calendar:agenda")}
                >
                  <FaListUl />
                </button>
              </div>

              <div className="cal-search">
                <FaSearch />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("calendar:search_placeholder")}
                />
                {searchResults && (
                  <div className="cal-search-results">
                    {searchResults.length === 0 && (
                      <div className="cal-search-empty">{t("calendar:no_search_results", { q: search })}</div>
                    )}
                    {searchResults.map((r) => (
                      <button
                        key={`${r.kind}-${r.id}`}
                        type="button"
                        className="cal-search-hit"
                        onClick={() => {
                          setSearch("");
                          setSearchResults(null);
                          if (r.at) {
                            const d = new Date(r.at);
                            setViewDate(startOfMonth(d));
                            openDay(d);
                          }
                        }}
                      >
                        <i style={{ background: r.color || EVENT_COLORS.TASK }} />
                        <span>{r.title}</span>
                        <em>{r.kind.toLowerCase()}</em>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="cal-export">
                <button type="button" className="btn btn-outline-secondary btn-sm" title={t("calendar:export")}>
                  <FaDownload /> {t("calendar:export")}
                </button>
                <div className="cal-export-menu">
                  <button type="button" onClick={() => doExport("ics")}>
                    <FaCalendarAlt /> {t("calendar:export_ics")}
                  </button>
                  <button type="button" onClick={() => doExport("csv")}>
                    <FaListUl /> {t("calendar:export_csv")}
                  </button>
                  <label className="cal-import-label">
                    <FaUpload /> {t("calendar:import_ics")}
                    <input type="file" accept=".ics,text/calendar" hidden onChange={(e) => onImportFile(e.target.files?.[0])} />
                  </label>
                </div>
              </div>

              <button type="button" className="btn btn-primary btn-sm" onClick={() => setModal({ type: "task", day: selectedDay })}>
                <FaPlus /> {t("calendar:new_task")}
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="cal-filters">
            {["ALL", "TASK", "ASSESSMENT", "GOAL", "CERTIFICATE", "CONTEST", "COMPLETED"].map((f) => (
              <button
                key={f}
                type="button"
                className={`cal-filter-chip ${filter === f ? "is-active" : ""}`}
                style={f !== "ALL" && f !== "COMPLETED" ? { "--chip": EVENT_COLORS[f] } : undefined}
                onClick={() => setFilter(f)}
              >
                {t(FILTER_KEY(f))}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="cal-skeleton" aria-busy="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton" />
              ))}
            </div>
          ) : (
            <div className="cal-layout">
              {/* ------------------------- Month / Agenda ------------------------- */}
              <div className="cal-main">
                {view === "month" ? (
                  <div className="cal-month-view">
                    <div className="cal-weekdays">
                      {weekdays.map((d) => (
                        <div key={d} className="cal-weekday">{d}</div>
                      ))}
                    </div>
                    <div className="cal-grid">
                      {grid.map((day) => {
                        const key = iso(day);
                        const counts = visibleCounts(day);
                        const isToday = key === iso(today);
                        const isSelected = key === iso(selectedDay);
                        const items = applyFilter(dayItems(day)).slice(0, 3);
                        const total = applyFilter(dayItems(day)).length;
                        return (
                          <div
                            key={key}
                            className={`cal-day ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""} ${
                              day.getMonth() !== viewDate.getMonth() ? "is-outside" : ""
                            }`}
                            onClick={() => openDay(day)}
                          >
                            <div className="cal-day-top">
                              <span className="cal-day-num">{day.getDate()}</span>
                              <div className="cal-day-counts">
                                <CountPill color={EVENT_COLORS.TASK} count={counts.tasks} label={t("calendar:legend_tasks")} />
                                <CountPill color={EVENT_COLORS.REMINDER} count={counts.reminders} label={t("calendar:legend_reminders")} />
                                <CountPill color="#22C55E" count={counts.sessions} label={t("calendar:legend_goals")} />
                                <CountPill color={EVENT_COLORS.ASSESSMENT} count={counts.assessments} label={t("calendar:legend_assessments")} />
                                <CountPill color={EVENT_COLORS.CERTIFICATE} count={counts.certificates} label={t("calendar:legend_certificates")} />
                                <CountPill color={EVENT_COLORS.CONTEST} count={counts.contests} label={t("calendar:legend_contests")} />
                              </div>
                            </div>
                            <div className="cal-day-chips">
                              {items.map((it, idx) => (
                                <Chip
                                  key={`${it.id || it.refId || idx}-${idx}`}
                                  color={it.color}
                                  title={it.title}
                                  time={it.at && (it.at.getHours() !== 0 || it.at.getMinutes() !== 0) ? prettyTime(it.at) : null}
                                  done={it.completed}
                                  onClick={() => {
                                    if (it.id && !it.auto) {
                                      if (it.eventType === "TASK") setModal({ type: "task", item: it });
                                      else if (it.eventType === "REMINDER") setModal({ type: "reminder", item: it });
                                      else setModal({ type: "event", item: it });
                                    } else {
                                      openDay(day);
                                    }
                                  }}
                                />
                              ))}
                              {total > 3 && (
                                <span className="cal-more" onClick={() => openDay(day)}>
                                  {t("calendar:more_count", { count: total - 3 })}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="cal-agenda-view">
                    {agendaDays.length === 0 && (
                      <div className="cal-empty-state">
                        <FaCalendarAlt />
                        <p>{t("calendar:no_upcoming")}</p>
                      </div>
                    )}
                    {agendaDays.map(({ day, items }) => (
                      <div key={iso(day)} className="cal-agenda-day">
                        <button type="button" className="cal-agenda-date" onClick={() => openDay(day)}>
                          <span className="cal-agenda-dow">{day.toLocaleDateString(undefined, { weekday: "short" })}</span>
                          <span className="cal-agenda-num">{day.getDate()}</span>
                          <span className="cal-agenda-mon">{day.toLocaleDateString(undefined, { month: "short" })}</span>
                        </button>
                        <div className="cal-agenda-items">
                          {items.map((it, idx) => (
                            <div key={`${it.id || it.refId || idx}-${idx}`} className="cal-agenda-item">
                              <i style={{ background: it.color }} />
                              <span className="cal-agenda-time">
                                {it.at && (it.at.getHours() !== 0 || it.at.getMinutes() !== 0) ? prettyTime(it.at) : t("calendar:all_day")}
                              </span>
                              <span className="cal-agenda-title">{it.title}</span>
                              <em>{it.eventType?.toLowerCase()}</em>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ------------------------- Right rail: upcoming + goals ------------------------- */}
              <aside className="cal-rail">
                <div className="cal-rail-card">
                  <header className="cal-rail-head">
                    <h3>{t("calendar:upcoming")}</h3>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal({ type: "reminder", day: selectedDay })}>
                      <FaPlus /> {t("calendar:new_reminder")}
                    </button>
                  </header>
                  <div className="cal-rail-body">
                    {upcoming.length === 0 && <p className="cal-empty-hint">{t("calendar:no_upcoming")}</p>}
                    {upcoming.map((u, i) => {
                      const when = parseIso(u.at);
                      const label =
                        when && iso(when) === iso(today)
                          ? t("calendar:time_today")
                          : when && iso(when) === iso(addDays(today, 1))
                            ? t("calendar:time_tomorrow")
                            : when
                              ? when.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })
                              : "";
                      return (
                        <button
                          key={`${u.kind}-${u.refId || u.id}-${i}`}
                          type="button"
                          className="cal-upcoming-row"
                          onClick={() => {
                            const d = when ? new Date(when) : new Date();
                            setViewDate(startOfMonth(d));
                            openDay(d);
                          }}
                        >
                          <i style={{ background: u.color }} />
                          <span className="cal-upcoming-main">
                            <strong>{u.title}</strong>
                            <em>{u.kind.toLowerCase()}</em>
                          </span>
                          <span className="cal-upcoming-when">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cal-rail-card">
                  <header className="cal-rail-head">
                    <h3>{t("calendar:goals")}</h3>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModal({ type: "goal" })}>
                      <FaPlus /> {t("calendar:new_goal")}
                    </button>
                  </header>
                  <div className="cal-rail-body">
                    {(data?.goals || []).length === 0 && (
                      <p className="cal-empty-hint">
                        <FaBullseye /> {t("calendar:no_goals")}
                      </p>
                    )}
                    {(data?.goals || []).map((g) => (
                      <div key={g.id} className="cal-goal">
                        <div className="cal-goal-head">
                          <strong>{g.title}</strong>
                          <span className="cal-goal-pct">
                            {g.currentValue}/{g.targetValue} {g.unit} · {Math.round(g.progressPercent || 0)}%
                          </span>
                        </div>
                        <div className="cal-goal-bar">
                          <div
                            className="cal-goal-fill"
                            style={{ width: `${Math.min(g.progressPercent || 0, 100)}%`, background: g.color }}
                          />
                        </div>
                        <div className="cal-goal-actions">
                          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => addGoalProgress(g, 1)}>
                            +1
                          </button>
                          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => addGoalProgress(g, 5)}>
                            +5
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModal({ type: "goal", item: g })}>
                            <FaPencilAlt />
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm cal-danger" onClick={() => deleteGoal(g)}>
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>

      {/* Day Planner drawer */}
      {drawerOpen && (
        <DayDrawer
          day={selectedDay}
          data={data}
          noteDraft={noteDraft}
          setNoteDraft={setNoteDraft}
          onSaveNote={saveNote}
          onEditTask={(task) => setModal({ type: "task", item: task })}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
          onEditReminder={(r) => setModal({ type: "reminder", item: r })}
          onCompleteReminder={completeReminder}
          onDeleteReminder={deleteReminder}
          onEditEvent={(ev) => !ev.auto && setModal({ type: "event", item: ev })}
          onSnoozeReminder={snoozeReminder}
          onClose={() => setDrawerOpen(false)}
          onAdd={(type, day) => setModal({ type, day })}
        />
      )}

      {/* Modals */}
      {renderModal()}

      {/* Delete confirm */}
      {deleting && (
        <div className="cal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setDeleting(null)}>
          <div className="cal-modal cal-modal-sm" role="alertdialog" aria-label={t("calendar:delete")}>
            <header className="cal-modal-head">
              <h3>{t("calendar:delete")}</h3>
              <button type="button" className="cal-icon-btn" onClick={() => setDeleting(null)}>
                <FaTimes />
              </button>
            </header>
            <div className="cal-modal-body">
              <p>{t("calendar:delete_confirm", { title: deleting.title })}</p>
            </div>
            <footer className="cal-modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleting(null)}>
                {t("calendar:cancel")}
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete}>
                {t("calendar:delete")}
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
