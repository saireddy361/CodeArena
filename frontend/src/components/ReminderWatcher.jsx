import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { calendarApi } from "../api/calendarApi";
import { notify } from "../utils/notify";

const POLL_MS = 30_000;
const WINDOW_MS = 90_000; // fire toasts within 90s of the reminder time
const SHOWN_KEY = "ca:cal:shown";

/**
 * Global reminder watcher — polls upcoming calendar reminders and fires a
 * toast + AI pulse the moment one is due, even when the user is not on the
 * Calendar page. The backend separately persists a bell notification via the
 * scheduler, so a reminder always lands in the Notification Center.
 */
export default function ReminderWatcher() {
  const { t } = useTranslation();
  const lastRef = useRef({});

  useEffect(() => {
    let shown = {};
    try {
      shown = JSON.parse(localStorage.getItem(SHOWN_KEY) || "{}");
    } catch {
      /* ignore */
    }

    const check = async () => {
      const hasToken = localStorage.getItem("token");
      if (!hasToken) return;
      try {
        const res = await calendarApi.upcoming(25);
        const items = res.data?.data || [];
        const now = Date.now();
        let changed = false;

        for (const item of items) {
          if (item.kind !== "REMINDER" || !item.at) continue;
          const at = new Date(item.at).getTime();
          const key = `${item.refId}-${item.at}`;
          // Fire when the reminder time is in the past but only within the window
          if (at > now || now - at > WINDOW_MS) continue;
          if (shown[key]) continue;
          const last = lastRef.current[key];
          if (last && now - last < POLL_MS * 0.6) continue;
          lastRef.current[key] = now;
          shown[key] = now;
          changed = true;
          const body = `${item.title} — ${t("calendar:reminder_watcher_title", { defaultValue: "Calendar reminder" })}`;
          notify.info(`🔔 ${body}`);
        }

        if (changed) {
          try {
            localStorage.setItem(SHOWN_KEY, JSON.stringify(shown));
          } catch {
            /* ignore */
          }
        }
      } catch {
        /* offline or unauthenticated — try again next poll */
      }
    };

    check();
    const id = setInterval(check, POLL_MS);
    return () => clearInterval(id);
  }, [t]);

  return null;
}
