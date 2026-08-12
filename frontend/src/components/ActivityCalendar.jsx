import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../api/axios";
import "../styles/activity-calendar.css";

const CELL = 14; // px
const GAP = 3; // px
const COL = CELL + GAP; // 17px
const WEEKDAY_GUTTER = 30; // px

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const FILTERS = ["all", "problems", "practice", "assessments", "certificates"];

const LEVEL_COLORS = ["l0", "l1", "l2", "l3", "l4"];

/* ------------------------------ date helpers ------------------------------ */
function toKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function fmtDate(key, locale) {
  const d = parseKey(key);
  return d.toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" });
}

function fmtTime(iso, locale) {
  try {
    return new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

/* ------------------------------ grid builder ------------------------------ */
function buildWeeks(year) {
  const jan1 = new Date(year, 0, 1);
  const firstMonday = new Date(jan1);
  const offset = (jan1.getDay() + 6) % 7; // days since Monday (0 = Mon)
  firstMonday.setDate(jan1.getDate() - offset);

  const dec31 = new Date(year, 11, 31);
  const totalDays = Math.round((dec31 - firstMonday) / 86400000) + 1;
  const weekCount = Math.max(52, Math.ceil(totalDays / 7));

  const weeks = [];
  for (let w = 0; w < weekCount; w++) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(firstMonday);
      d.setDate(firstMonday.getDate() + w * 7 + i);
      week.push({ date: d, inYear: d.getFullYear() === year, key: toKey(d) });
    }
    weeks.push(week);
  }
  return weeks;
}

function buildMonthLabels(weeks) {
  const labels = [];
  let prevMonth = -1;
  weeks.forEach((week, i) => {
    const firstInYear = week.find((d) => d.inYear);
    if (!firstInYear) return;
    const m = firstInYear.date.getMonth();
    if (m !== prevMonth) {
      labels.push({ col: i, label: MONTHS[m] });
      prevMonth = m;
    }
  });
  return labels;
}

/* ------------------------------ aggregation ------------------------------ */
function activityValue(day, filter) {
  if (!day) return 0;
  switch (filter) {
    case "problems":
      return day.solved * 3 + day.submissions;
    case "practice":
      return day.submissions;
    case "assessments":
      return day.assessments * 3;
    case "certificates":
      return (day.certificates + day.badges) * 4;
    default:
      return (
        day.solved * 3 +
        day.submissions +
        day.accepted +
        day.certificates * 4 +
        day.badges * 4 +
        day.assessments * 3
      );
  }
}

function levelOf(value) {
  if (value <= 0) return 0;
  if (value === 1) return 1;
  if (value <= 4) return 2;
  if (value <= 9) return 3;
  return 4;
}

function isActiveDay(day) {
  return (
    day &&
    (day.solved + day.submissions + day.certificates + day.badges + day.assessments > 0)
  );
}

function computeYearStats(dayMap) {
  const days = Object.values(dayMap).filter(isActiveDay);
  let solved = 0, xp = 0, subs = 0, acc = 0, wrong = 0, certs = 0, badges = 0, asmt = 0;
  const langCount = {};
  const diffCount = {};
  const byMonth = {};
  let bestDay = null;

  for (const d of days) {
    solved += d.solved; xp += d.xp; subs += d.submissions;
    acc += d.accepted; wrong += d.wrong; certs += d.certificates;
    badges += d.badges; asmt += d.assessments;
    (d.languages || []).forEach((l) => { langCount[l] = (langCount[l] || 0) + 1; });
    (d.difficulties || []).forEach((df) => { diffCount[df] = (diffCount[df] || 0) + 1; });
    const m = parseKey(d.date).getMonth();
    byMonth[m] = (byMonth[m] || 0) + d.solved;
    if (!bestDay || d.solved > bestDay.solved) bestDay = { date: d.date, solved: d.solved };
  }

  const top = (obj) => {
    const entries = Object.entries(obj);
    if (entries.length === 0) return null;
    return entries.sort((a, b) => b[1] - a[1])[0][0];
  };

  return {
    activeDays: days.length,
    solved,
    xp,
    submissions: subs,
    accepted: acc,
    wrong,
    certificates: certs,
    badges,
    assessments: asmt,
    acceptanceRate: subs > 0 ? Math.round((acc / subs) * 1000) / 10 : 0,
    topLanguage: top(langCount),
    topDifficulty: top(diffCount),
    bestDay,
    mostActiveMonth: (() => {
      const entries = Object.entries(byMonth);
      if (entries.length === 0) return null;
      entries.sort((a, b) => b[1] - a[1]);
      return MONTHS[Number(entries[0][0])];
    })(),
    avgPerDay: days.length > 0 ? Math.round((solved / days.length) * 10) / 10 : 0,
    monthlyGrowth: (() => {
      const months = Object.keys(byMonth).map(Number).sort((a, b) => a - b);
      if (months.length < 2) return null;
      const first = byMonth[months[0]];
      const last = byMonth[months[months.length - 1]];
      if (first <= 0) return null;
      return Math.round(((last - first) / first) * 100);
    })(),
  };
}

function computeStreaks(dayMap) {
  const dates = Object.values(dayMap)
    .filter((d) => (d.solved || 0) > 0)
    .map((d) => parseKey(d.date))
    .sort((a, b) => a - b);
  const emptySet = new Set();
  if (dates.length === 0) return { longest: 0, current: 0, currentDays: emptySet };

  // longest run of consecutive days
  let longest = 1, run = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = Math.round((dates[i] - dates[i - 1]) / 86400000);
    run = diff === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  // current run — allowed to end yesterday (today may still be empty)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const last = dates[dates.length - 1];
  const daysSinceLast = Math.round((today - last) / 86400000);
  if (daysSinceLast > 1) return { longest, current: 0, currentDays: emptySet };

  let current = 1;
  const currentSet = new Set([toKey(last)]);
  for (let i = dates.length - 2; i >= 0; i--) {
    const diff = Math.round((dates[i + 1] - dates[i]) / 86400000);
    if (diff === 1) {
      current++;
      currentSet.add(toKey(dates[i]));
    } else break;
  }
  return { longest, current, currentDays: currentSet };
}

/* ========================================================================== */
export default function ActivityCalendar({ profile = {}, showInsights = false }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const currentYear = new Date().getFullYear();
  const createdAtYear = profile.createdAt
    ? new Date(profile.createdAt).getFullYear()
    : currentYear;
  const years = useMemo(
    () =>
      [currentYear, currentYear - 1, currentYear - 2].filter((y) => y >= createdAtYear),
    [currentYear, createdAtYear],
  );

  const [year, setYear] = useState(currentYear);
  const [dayMap, setDayMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [tooltip, setTooltip] = useState(null); // { key, x, y }
  const [selected, setSelected] = useState(null); // day key
  const [loadError, setLoadError] = useState(false);

  const cacheRef = useRef({});
  const scrollRef = useRef(null);
  const heatmapRef = useRef(null);
  const dayCloseRef = useRef(null);
  const lastCellRef = useRef(null);

  /* ---------------- fetch per year (cached) ---------------- */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setTooltip(null);
    setSelected(null);

    const cached = cacheRef.current[year];
    if (cached) {
      setDayMap(cached);
      setLoading(false);
      setLoadError(false);
      return () => { cancelled = true; };
    }

    api
      .get("/profile/activity", { params: { year } })
      .then((res) => {
        const list = res.data?.data || [];
        const map = {};
        list.forEach((d) => {
          if (d.date) map[d.date] = d;
        });
        cacheRef.current[year] = map;
        if (!cancelled) setDayMap(map);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(true);
        // Graceful fallback — derive solved-only days from the profile timeline
        // so the calendar still renders even if the new endpoint is unavailable.
        const map = {};
        (profile.activityTimeline || []).forEach((a) => {
          if (a.date && a.date.slice(0, 4) === String(year)) {
            map[a.date] = {
              date: a.date,
              solved: a.count || 0,
              xp: 0,
              submissions: 0,
              accepted: 0,
              wrong: 0,
              certificates: 0,
              badges: 0,
              assessments: 0,
              languages: [],
              difficulties: [],
              items: [],
            };
          }
        });
        if (!cancelled) setDayMap(map);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [year, profile.activityTimeline]);

  /* ---------------- memoized computations ---------------- */
  const weeks = useMemo(() => buildWeeks(year), [year]);
  const monthLabels = useMemo(() => buildMonthLabels(weeks), [weeks]);
  const stats = useMemo(() => computeYearStats(dayMap), [dayMap]);
  const streaks = useMemo(() => computeStreaks(dayMap), [dayMap]);

  const hasAnyActivity =
    (profile.activityTimeline?.length || 0) > 0 ||
    (profile.badges?.length || 0) > 0 ||
    (profile.certificates?.length || 0) > 0 ||
    (profile.assessmentHistory?.length || 0) > 0;

  const yearEmpty = !loading && stats.activeDays === 0;

  const cells = useMemo(() => {
    const out = [];
    weeks.forEach((week, w) => {
      week.forEach((cell, r) => {
        const day = dayMap[cell.key];
        const value = activityValue(day, filter);
        const level = cell.inYear ? levelOf(value) : 0;
        const isStreak = cell.inYear && streaks.currentDays.has(cell.key);
        const isToday = cell.inYear && cell.key === toKey(new Date()) && value > 0;
        out.push({ cell, level, day, isStreak, isToday, col: w + 2, row: r + 1 });
      });
    });
    return out;
  }, [weeks, dayMap, filter, streaks.currentDays]);

  /* Close the day panel with Escape. */
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  /* ---------------- interactions ---------------- */
  const showTooltip = useCallback((key, el) => {
    if (!key || !heatmapRef.current) return;
    const heat = heatmapRef.current.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const x = Math.max(
      WEEKDAY_GUTTER + 4,
      Math.min(rect.left - heat.left + rect.width / 2, heat.width - 88),
    );
    const y = rect.top - heat.top + rect.height;
    setTooltip({ key, x, y });
  }, []);

  const hideTooltip = useCallback(() => setTooltip(null), []);

  const openDay = useCallback((key, el) => {
    if (!key) return;
    lastCellRef.current = el;
    setSelected(key);
    setTooltip(null);
  }, []);

  /* Focus the dialog's close button on open; restore focus to the cell on close. */
  useEffect(() => {
    if (selected) {
      dayCloseRef.current?.focus({ preventScroll: true });
    } else if (lastCellRef.current) {
      lastCellRef.current.focus({ preventScroll: true });
    }
  }, [selected]);

  const selectedDay = selected ? dayMap[selected] : null;
  const selectedItems = useMemo(() => {
    if (!selectedDay?.items) return [];
    const sorted = [...selectedDay.items].sort(
      (a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0),
    );
    const groups = {
      SOLVED: [],
      SUBMISSION: [],
      CERTIFICATE: [],
      BADGE: [],
      ASSESSMENT: [],
    };
    sorted.forEach((it) => {
      (groups[it.type] || groups.SUBMISSION).push(it);
    });
    return Object.entries(groups).filter(([, list]) => list.length > 0);
  }, [selectedDay]);

  const locale = navigator.language || "en";
  const streakMsg = streaks.current > 0
    ? t("profile.ac_streak_msg", {
        defaultValue: "🔥 You solved problems for {{count}} consecutive days.",
        count: streaks.current,
      })
    : t("profile.ac_no_streak", {
        defaultValue: "Solve a problem today to start a new streak.",
      });

  /* ---------------- render ---------------- */
  return (
    <section className="ac-card" aria-label={t("profile.ac_title", { defaultValue: "Activity Calendar" })}>
      {/* Header */}
      <header className="ac-header">
        <div className="ac-header-title">
          <h3>{t("profile.ac_title", { defaultValue: "Activity Calendar" })}</h3>
          <p>
            {t("profile.ac_subtitle", {
              defaultValue: "Your coding activity over the last 365 days",
            })}
          </p>
        </div>
        <div className="ac-header-controls">
          <label className="ac-year-label" htmlFor={`ac-year-${year}`}>
            {t("profile.ac_year", { defaultValue: "Year" })}
          </label>
          <select
            id={`ac-year-${year}`}
            className="ac-year-select"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label={t("profile.ac_year", { defaultValue: "Year" })}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </header>

      {loading ? (
        /* Skeleton while loading */
        <div className="ac-loading" aria-busy="true">
          <div className="ac-loading-summary">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="skeleton ac-loading-stat" />
            ))}
          </div>
          <div className="ac-loading-grid">
            {Array.from({ length: 53 * 7 }).map((_, i) => (
              <span key={i} className="skeleton ac-loading-cell" />
            ))}
          </div>
        </div>
      ) : !hasAnyActivity && yearEmpty ? (
        /* Global empty state */
        <div className="ac-empty">
          <div className="ac-empty-art" aria-hidden>
            <span className="ac-empty-cell c1" />
            <span className="ac-empty-cell c2" />
            <span className="ac-empty-cell c3" />
            <span className="ac-empty-cell c4" />
            <span className="ac-empty-cell c5" />
            <span className="ac-empty-face">📈</span>
          </div>
          <h4>{t("profile.ac_empty_title", { defaultValue: "Start solving problems today!" })}</h4>
          <p>
            {t("profile.ac_empty_sub", {
              defaultValue: "Your coding activity calendar lights up with every problem you solve.",
            })}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => navigate("/problems")}>
            {t("profile.ac_empty_cta", { defaultValue: "Solve Problems" })}
          </button>
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="ac-summary">
            <div className="ac-stat">
              <span className="ac-stat-icon">🔥</span>
              <div>
                <strong>{streaks.current}</strong>
                <span>{t("profile.ac_current_streak", { defaultValue: "Current Streak" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">🏆</span>
              <div>
                <strong>{streaks.longest}</strong>
                <span>{t("profile.ac_longest_streak", { defaultValue: "Longest Streak" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">📅</span>
              <div>
                <strong>{stats.activeDays}</strong>
                <span>{t("profile.ac_active_days", { defaultValue: "Active Days" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">✅</span>
              <div>
                <strong>{stats.solved}</strong>
                <span>{t("profile.ac_problems_solved", { defaultValue: "Problems Solved" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">⚡</span>
              <div>
                <strong>{stats.xp}</strong>
                <span>{t("profile.ac_total_xp", { defaultValue: "Total XP" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">🎯</span>
              <div>
                <strong>{stats.acceptanceRate}%</strong>
                <span>{t("profile.ac_acceptance", { defaultValue: "Acceptance Rate" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">💻</span>
              <div>
                <strong>{stats.topLanguage || "—"}</strong>
                <span>{t("profile.ac_top_language", { defaultValue: "Top Language" })}</span>
              </div>
            </div>
            <div className="ac-stat">
              <span className="ac-stat-icon">⭐</span>
              <div>
                <strong>{stats.topDifficulty || "—"}</strong>
                <span>{t("profile.ac_fav_difficulty", { defaultValue: "Favorite Difficulty" })}</span>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="ac-filters" role="group" aria-label={t("profile.ac_filters", { defaultValue: "Activity filters" })}>
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`ac-filter-chip ${filter === f ? "is-active" : ""}`}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {t(`profile.ac_filter_${f}`, {
                  defaultValue: f.charAt(0).toUpperCase() + f.slice(1),
                })}
              </button>
            ))}
          </div>

          {/* Heatmap */}
          <div className="ac-scroll" ref={scrollRef}>
            <div className="ac-heatmap" ref={heatmapRef}>
              {/* Month labels */}
              <div className="ac-months" aria-hidden>
                {monthLabels.map((m) => (
                  <span
                    key={`${m.col}-${m.label}`}
                    className="ac-month-label"
                    style={{ left: WEEKDAY_GUTTER + m.col * COL }}
                  >
                    {m.label}
                  </span>
                ))}
              </div>

              {/* Grid */}
              <div
                className="ac-grid"
                style={{ gridTemplateColumns: `${WEEKDAY_GUTTER}px repeat(${weeks.length}, ${COL}px)` }}
              >
                {/* Weekday gutter */}
                <span className="ac-weekday" style={{ gridColumn: 1, gridRow: 1 }}>Mon</span>
                <span className="ac-weekday" style={{ gridColumn: 1, gridRow: 3 }}>Wed</span>
                <span className="ac-weekday" style={{ gridColumn: 1, gridRow: 5 }}>Fri</span>

                {cells.map(({ cell, level, day, isStreak, isToday, col, row }) => {
                  if (!cell.inYear) {
                    return (
                      <span key={cell.key} className="ac-cell is-pad" aria-hidden style={{ gridColumn: col, gridRow: row }} />
                    );
                  }
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      className={`ac-cell ${LEVEL_COLORS[level]} ${isStreak ? "is-streak" : ""} ${isToday ? "is-today" : ""}`}
                      style={{ gridColumn: col, gridRow: row }}
                      tabIndex={level > 0 ? 0 : -1}
                      aria-label={t("profile.ac_cell_aria", {
                        defaultValue: "{{date}}: {{solved}} solved, {{subs}} submissions, {{acc}} accepted, {{xp}} XP",
                        date: fmtDate(cell.key, locale),
                        solved: day?.solved || 0,
                        subs: day?.submissions || 0,
                        acc: day?.accepted || 0,
                        xp: day?.xp || 0,
                      })}
                      onMouseEnter={(e) => showTooltip(cell.key, e.currentTarget)}
                      onMouseLeave={hideTooltip}
                      onFocus={(e) => showTooltip(cell.key, e.currentTarget)}
                      onBlur={hideTooltip}
                      onClick={(e) => openDay(cell.key, e.currentTarget)}
                    >
                      {isToday && <span className="ac-fire">🔥</span>}
                    </button>
                  );
                })}
              </div>

              {/* Tooltip */}
              <AnimatePresence>
                {tooltip && dayMap[tooltip.key] && (
                  <motion.div
                    className="ac-tooltip"
                    style={{ left: tooltip.x, top: tooltip.y }}
                    initial={{ opacity: 0, y: 4, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    role="tooltip"
                  >
                    <strong>{fmtDate(tooltip.key, locale)}</strong>
                    <div className="ac-tooltip-row">
                      <span>{t("profile.ac_tip_solved", { defaultValue: "Problems Solved" })}</span>
                      <b>{dayMap[tooltip.key].solved}</b>
                    </div>
                    <div className="ac-tooltip-row">
                      <span>{t("profile.ac_tip_subs", { defaultValue: "Submissions" })}</span>
                      <b>{dayMap[tooltip.key].submissions}</b>
                    </div>
                    <div className="ac-tooltip-row">
                      <span>{t("profile.ac_tip_accepted", { defaultValue: "Accepted" })}</span>
                      <b>{dayMap[tooltip.key].accepted}</b>
                    </div>
                    <div className="ac-tooltip-row">
                      <span>{t("profile.ac_tip_wrong", { defaultValue: "Wrong" })}</span>
                      <b>{dayMap[tooltip.key].wrong}</b>
                    </div>
                    <div className="ac-tooltip-row">
                      <span>{t("profile.ac_tip_xp", { defaultValue: "XP Earned" })}</span>
                      <b>+{dayMap[tooltip.key].xp}</b>
                    </div>
                    <div className="ac-tooltip-row">
                      <span>{t("profile.ac_tip_certs", { defaultValue: "Certificates" })}</span>
                      <b>{dayMap[tooltip.key].certificates}</b>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer: streak message + legend */}
          <div className="ac-footer">
            <p className="ac-streak-msg">{streakMsg}</p>
            <div className="ac-legend">
              <span>{t("profile.less", { defaultValue: "Less" })}</span>
              {LEVEL_COLORS.map((c) => (
                <span key={c} className={`ac-legend-cell ${c}`} />
              ))}
              <span>{t("profile.more", { defaultValue: "More" })}</span>
            </div>
          </div>

          {/* Insights card beside the calendar */}
          {showInsights && (
            <div className="ac-insights">
              <h4>{t("profile.ac_insights_title", { defaultValue: "Insights" })}</h4>
              <div className="ac-insights-grid">
                <div className="ac-insight">
                  <span className="ac-insight-icon">🔥</span>
                  <div>
                    <strong>{stats.bestDay ? fmtDate(stats.bestDay.date, locale) : "—"}</strong>
                    <span>
                      {t("profile.ac_ins_best_day", {
                        defaultValue: "Best Coding Day ({{n}} solved)",
                        n: stats.bestDay?.solved || 0,
                      })}
                    </span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">📆</span>
                  <div>
                    <strong>{stats.mostActiveMonth || "—"}</strong>
                    <span>{t("profile.ac_ins_month", { defaultValue: "Most Active Month" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">⏱️</span>
                  <div>
                    <strong>{stats.avgPerDay}</strong>
                    <span>{t("profile.ac_ins_avg", { defaultValue: "Avg Problems / Day" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">🏅</span>
                  <div>
                    <strong>{stats.accepted}</strong>
                    <span>{t("profile.ac_ins_accepted", { defaultValue: "Total Accepted" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">❌</span>
                  <div>
                    <strong>{stats.wrong}</strong>
                    <span>{t("profile.ac_ins_wrong", { defaultValue: "Wrong Attempts" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">💻</span>
                  <div>
                    <strong>{stats.topLanguage || "—"}</strong>
                    <span>{t("profile.ac_ins_lang", { defaultValue: "Favorite Language" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">⭐</span>
                  <div>
                    <strong>{stats.topDifficulty || "—"}</strong>
                    <span>{t("profile.ac_ins_diff", { defaultValue: "Favorite Difficulty" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">📈</span>
                  <div>
                    <strong>
                      {stats.monthlyGrowth === null ? "—" : `${stats.monthlyGrowth >= 0 ? "+" : ""}${stats.monthlyGrowth}%`}
                    </strong>
                    <span>{t("profile.ac_ins_growth", { defaultValue: "Monthly Growth" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">📜</span>
                  <div>
                    <strong>{stats.certificates}</strong>
                    <span>{t("profile.ac_ins_certs", { defaultValue: "Total Certificates" })}</span>
                  </div>
                </div>
                <div className="ac-insight">
                  <span className="ac-insight-icon">🚀</span>
                  <div>
                    <strong>{stats.xp}</strong>
                    <span>{t("profile.ac_ins_xp", { defaultValue: "Total XP Earned" })}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {loadError && (
            <p className="ac-fallback-note">
              {t("profile.ac_fallback", {
                defaultValue: "Live per-day details are unavailable right now — showing solves from your profile.",
              })}
            </p>
          )}
        </>
      )}

      {/* Day detail panel */}
      <AnimatePresence>
        {selected && selectedDay && (
          <motion.div
            key={selected}
            className="ac-day-panel"
            role="dialog"
            aria-label={fmtDate(selected, locale)}
            initial={{ x: 340, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
          >
            <header className="ac-day-head">
              <div>
                <span className="ac-day-kicker">{year}</span>
                <h4>{fmtDate(selected, locale)}</h4>
              </div>
              <button
                type="button"
                ref={dayCloseRef}
                className="ac-day-close"
                onClick={() => setSelected(null)}
                aria-label={t("profile.ac_close_day", { defaultValue: "Close" })}
              >
                ✕
              </button>
            </header>

            <div className="ac-day-chips">
              <span className="ac-day-chip">
                ✅ {selectedDay.solved} {t("profile.ac_day_solved", { defaultValue: "solved" })}
              </span>
              <span className="ac-day-chip">
                🟢 {selectedDay.accepted} {t("profile.ac_day_acc", { defaultValue: "accepted" })}
              </span>
              <span className="ac-day-chip">
                ❌ {selectedDay.wrong} {t("profile.ac_day_wrong", { defaultValue: "wrong" })}
              </span>
              <span className="ac-day-chip is-xp">⚡ +{selectedDay.xp} XP</span>
            </div>

            <div className="ac-day-list">
              {selectedItems.length === 0 && (
                <p className="ac-day-empty">
                  {t("profile.ac_day_empty", { defaultValue: "No detailed activity recorded for this day." })}
                </p>
              )}
              {selectedItems.map(([type, items]) => (
                <div key={type} className="ac-day-group">
                  <h5>
                    {type === "SOLVED" && "✅ Solved Problems"}
                    {type === "SUBMISSION" && "💻 Submissions"}
                    {type === "CERTIFICATE" && "📜 Certificates"}
                    {type === "BADGE" && "🏅 Badges"}
                    {type === "ASSESSMENT" && "📋 Assessments"}
                  </h5>
                  {items.map((it, i) => (
                    <div key={i} className="ac-day-item">
                      <div className="ac-day-item-main">
                        <span className="ac-day-item-title">{it.title || "—"}</span>
                        <span className="ac-day-item-meta">
                          {it.status && <em className={`ac-day-status ${it.status === "ACCEPTED" ? "is-ok" : ""}`}>{it.status}</em>}
                          {it.language && <span>{it.language}</span>}
                          {it.difficulty && <span>{it.difficulty}</span>}
                          {it.xp != null && it.xp > 0 && <span className="ac-day-xp">+{it.xp} XP</span>}
                        </span>
                      </div>
                      {it.timestamp && (
                        <span className="ac-day-time">{fmtTime(it.timestamp, locale)}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
