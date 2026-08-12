import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import CertificateModal from "../components/CertificateModal";
import { certifications } from "../api/certificationApi";
import { notify } from "../utils/notify";
import ActivityCalendar from "../components/ActivityCalendar";
import "../components/DashboardCard.css";

function getBadgeIcon(code) {
  const map = {
    FIRST_SOLVED: "🌟",
    TEN_SOLVED: "⭐",
    HUNDRED_SOLVED: "🥇",
    SEVEN_DAY_STREAK: "🔥",
    TEN_DAY_STREAK: "💪",
    HARD_PROBLEM_MASTER: "⚡",
    TOP_PERFORMER: "🏆",
    ASSESSMENT_WINNER: "👑",
    FAST_SOLVER: "⚡",
  };
  return map[code] || "🎖️";
}

function LanguageBar({ label, value, total, color }) {
  const { t } = useTranslation();
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="language-bar-row">
      <div className="language-bar-header">
        <span className="language-bar-name">{label}</span>
        <span className="language-bar-meta">
          {value} {t("profile.problem_count", { count: value })} · {Math.round(pct)}%
        </span>
      </div>
      <div className="language-bar-track">
        <div
          className="language-bar-fill"
          style={{ width: `${pct}%`, background: color || "var(--color-primary)" }}
        />
      </div>
    </div>
  );
}

function AchievementCard({ badge, locked }) {
  const { t } = useTranslation();
  const [imgErr, setImgErr] = useState(false);
  return (
    <div className={`achievement-card ${locked ? "locked" : "unlocked"}`}>
      <div className="achievement-icon">
        {badge.badgeImage && !imgErr ? (
          <img
            src={badge.badgeImage}
            alt=""
            className="achievement-icon-img"
            onError={() => setImgErr(true)}
          />
        ) : (
          getBadgeIcon(badge.badgeCode || badge.code)
        )}
      </div>
      <div className="achievement-title">{badge.title || badge.name}</div>
      {badge.description && <div className="achievement-desc">{badge.description}</div>}
      {badge.earnedAt && (
        <div className="achievement-date">
          {new Date(badge.earnedAt).toLocaleDateString()}
        </div>
      )}
      {locked && <div className="achievement-locked-hint">{t("profile.unlock_hint")}</div>}
    </div>
  );
}

function CertificateCard({ cert, onView }) {
  const { t } = useTranslation();
  return (
    <div className="card card-interactive profile-cert-card" onClick={() => onView(cert)}>
      <div className="profile-cert-badge" aria-hidden>
        {cert.badge || "📜"}
      </div>
      <div className="profile-cert-body">
        <div className="profile-cert-name">{cert.name}</div>
        {cert.description && (
          <div className="profile-cert-desc">{cert.description}</div>
        )}
        <div className="profile-cert-meta">
          {cert.issueDate ? new Date(cert.issueDate).toLocaleDateString() : "—"}
          {" · "}
          <code>{cert.certificateId?.slice(0, 12)}…</code>
        </div>
      </div>
      <div className="profile-cert-actions">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            onView(cert);
          }}
        >
          {t("profile.preview")}
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            window.open(certifications.downloadUrl(cert.certificateId), "_blank");
          }}
          title={t("profile.download")}
        >
          ⬇
        </button>
      </div>
    </div>
  );
}

function EmptyState({ icon, text, sub }) {
  const { t } = useTranslation();
  return (
    <div className="section-card">
      <div className="profile-empty">
        <div className="profile-empty-icon">{icon || "📭"}</div>
        <p className="profile-empty-text">{text || t("profile.no_data")}</p>
        {sub && <p className="profile-empty-sub">{sub}</p>}
      </div>
    </div>
  );
}

function Section({ title, children, bodyClassName = "" }) {
  return (
    <section className="section-card">
      {title && (
        <header className="section-head">
          <h3 className="section-title">{title}</h3>
        </header>
      )}
      <div className={`section-body ${bodyClassName}`.trim()}>{children}</div>
    </section>
  );
}

function groupActivityByDate(activities) {
  const groups = {};
  (activities || []).forEach((a) => {
    const key = a.date || "unknown";
    if (!groups[key]) groups[key] = [];
    groups[key].push(a);
  });
  return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
}

function getWeeklySolved(activityTimeline) {
  const now = new Date();
  let count = 0;
  (activityTimeline || []).forEach((a) => {
    if (!a.date) return;
    const d = new Date(a.date);
    const diff = (now - d) / (1000 * 60 * 60 * 24);
    if (diff >= 0 && diff <= 7) count += a.count || 0;
  });
  return count;
}

export default function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [profile, setProfile] = useState({});
  const [tab, setTab] = useState("overview");
  const [viewCert, setViewCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [schedule, setSchedule] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [editAvatarValue, setEditAvatarValue] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/profile");
      const data = res.data.data || {};
      setUser(data);
      setProfile(data);
      setEditNameValue(data.fullName || "");
      setEditAvatarValue(data.avatarUrl || "");
      // Schedule summary — upcoming tasks, reminders and assessments.
      api
        .get("/calendar/upcoming", { params: { limit: 8 } })
        .then((r) => setSchedule(r.data?.data || []))
        .catch(() => setSchedule([]));
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveProfile = useCallback(async () => {
    const trimmed = editNameValue.trim();
    if (!trimmed) {
      notify.error(t("profile.name_empty"));
      return;
    }
    try {
      setSavingProfile(true);
      const body = { fullName: trimmed };
      if (editAvatarValue) body.avatarUrl = editAvatarValue;
      await api.put("/profile", body);
      const newAvatarUrl = editAvatarValue || profile.avatarUrl || "";
      setProfile(prev => ({ ...prev, fullName: trimmed, avatarUrl: newAvatarUrl }));
      setUser(prev => ({ ...prev, fullName: trimmed, avatarUrl: newAvatarUrl }));
      if (newAvatarUrl) localStorage.setItem("avatarUrl", newAvatarUrl);
      else localStorage.removeItem("avatarUrl");
      setShowEditModal(false);
      notify.success(t("profile.updated"));
    } catch {
      notify.error(t("profile.update_failed"));
    } finally {
      setSavingProfile(false);
    }
  }, [editNameValue, editAvatarValue, profile, t]);

  const handleAvatarFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify.error(t("profile.image_required"));
      return;
    }
    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post("/profile/avatar", formData);
      const newUrl = res.data?.data?.avatarUrl;
      if (!newUrl) throw new Error("No avatar URL returned");
      setEditAvatarValue(newUrl);
      setProfile(prev => ({ ...prev, avatarUrl: newUrl }));
      setUser(prev => ({ ...prev, avatarUrl: newUrl }));
      localStorage.setItem("avatarUrl", newUrl);
      notify.success(t("profile.picture_uploaded"));
    } catch {
      notify.error(t("profile.picture_failed"));
    } finally {
      setUploadingAvatar(false);
    }
  }, [t]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!isAdmin) certifications.checkMilestones().catch(() => {});
  }, [isAdmin]);

  const {
    fullName = "—",
    email = "—",
    role = "USER",
    createdAt = "",
    totalXp = 0,
    level = 1,
    xpToNextLevel = 0,
    xpInLevel = 0,
    currentStreak = 0,
    longestStreak = 0,
    problemsSolved = 0,
    rank = 0,
    totalUsers = 0,
    acceptanceRate = 0,
    languageBreakdown = {},
    badges = [],
    certificates = [],
    assessmentHistory = [],
    activityTimeline = [],
    skillProgress = [],
    recentActivity = [],
    skillPaths = [],
    allCertifications = [],
    lockedAchievements = [],
  } = profile;

  const initial = (fullName || "U").charAt(0).toUpperCase();
  const avatarUrl = profile.avatarUrl || "";
  const timelineGroups = useMemo(
    () => groupActivityByDate(activityTimeline),
    [activityTimeline]
  );
  const weeklySolved = useMemo(
    () => getWeeklySolved(activityTimeline),
    [activityTimeline]
  );
  const langTotal = Object.values(languageBreakdown).reduce((s, v) => s + v, 0) || 1;
  const langColors = {
    Java: "var(--color-primary)",
    Python: "var(--color-accent)",
    "C++": "var(--color-warning)",
    C: "var(--color-info)",
    JavaScript: "var(--color-secondary)",
  };
  const xpPct =
    xpToNextLevel > 0 ? Math.min((xpInLevel / xpToNextLevel) * 100, 100) : 100;
  const weeklyGoal = 5;
  const weeklyPct = Math.min((weeklySolved / weeklyGoal) * 100, 100);

  const nowD = new Date();
  const todayIso = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}-${String(nowD.getDate()).padStart(2, "0")}`;
  const todaysTasks = schedule.filter((s) => s.kind === "TASK" && s.at && s.at.slice(0, 10) === todayIso);
  const upcomingTasks = schedule.filter((s) => s.kind === "TASK" && !(s.at && s.at.slice(0, 10) === todayIso));
  const nextReminder = schedule.find((s) => s.kind === "REMINDER");
  const upcomingAssessments = schedule.filter((s) => s.kind === "ASSESSMENT");
  const scheduleColor = (kind) =>
    kind === "REMINDER" ? "var(--color-error)"
      : kind === "ASSESSMENT" ? "var(--color-primary-soft)"
        : kind === "CERTIFICATE" ? "#D97706"
          : kind === "CONTEST" ? "#F97316"
            : kind === "TASK" ? "var(--color-primary)"
              : "var(--color-secondary)";
  const scheduleWhen = (at) => {
    if (!at) return "";
    const d = new Date(at);
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return d.toDateString() === new Date().toDateString() ? time : d.toLocaleDateString([], { weekday: "short", day: "numeric" }) + " · " + time;
  };

  const tabs = isAdmin
    ? [{ key: "overview", label: t("profile.tab_overview") }]
    : [
        { key: "overview", label: t("profile.tab_overview") },
        { key: "badges", label: t("profile.tab_achievements", { count: badges.length }) },
        { key: "certificates", label: t("profile.tab_certificates", { count: certificates.length }) },
        { key: "skill-paths", label: t("profile.tab_skill_paths") },
        { key: "assessments", label: t("profile.tab_assessments") },
        { key: "activity", label: t("profile.tab_activity") },
      ];

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content profile-page">
          {/* Hero */}
          <header className="profile-hero">
            <div className="profile-hero-main">
              <div className="profile-hero-top">
                <div className="profile-hero-avatar" aria-hidden>
                  <span className="profile-hero-avatar-fallback">{initial}</span>
                  {avatarUrl && (
                    <img src={avatarUrl} alt="" className="profile-hero-avatar-img" onError={e => { e.target.style.display = "none"; }} />
                  )}
                </div>
                <div className="profile-hero-info">
                  <div className="profile-hero-name-wrap">
                    <h1 className="profile-hero-name">{loading ? t("profile.loading") : fullName}</h1>
                    {!loading && (
                      <button
                        className="profile-edit-btn"
                        onClick={() => { setEditNameValue(fullName); setEditAvatarValue(profile.avatarUrl || ""); setShowEditModal(true); }}
                        title={t("profile.edit_profile")}
                        aria-label={t("profile.edit_profile")}
                      >
                        ✎
                      </button>
                    )}
                  </div>
                  <p className="profile-hero-email">{loading ? "—" : email}</p>
                  <div className="profile-hero-tags">
                    <span className="badge badge-primary">{role}</span>
                    {!isAdmin && <span className="badge badge-info">{t("profile.level_short", { level })}</span>}
                    {!isAdmin && (
                      <span className="badge badge-success">{totalXp} {t("profile.xp")}</span>
                    )}
                    {!isAdmin && rank > 0 && (
                      <span className="badge badge-warning">{t("profile.rank", { rank })}</span>
                    )}
                  </div>
                </div>
              </div>

              {!isAdmin && (
                <div className="profile-hero-stats">
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{problemsSolved}</span>
                    <span className="profile-hero-stat-label">{t("profile.solved")}</span>
                  </div>
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{currentStreak}d</span>
                    <span className="profile-hero-stat-label">{t("profile.streak")}</span>
                  </div>
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{acceptanceRate}%</span>
                    <span className="profile-hero-stat-label">{t("profile.accuracy")}</span>
                  </div>
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{longestStreak}d</span>
                    <span className="profile-hero-stat-label">{t("profile.best")}</span>
                  </div>
                </div>
              )}
            </div>

            {!isAdmin && (
              <div className="profile-hero-xp">
                <div className="profile-hero-xp-header">
                  <span className="profile-hero-xp-label">
                    {t("profile.level_total_xp", { level, xp: totalXp })}
                  </span>
                  <span className="profile-hero-xp-text">
                    {xpToNextLevel > 0
                      ? t("profile.xp_to_next", { current: xpInLevel, next: xpToNextLevel, level: level + 1 })
                      : t("profile.max_level")}
                  </span>
                </div>
                <div
                  className="profile-hero-xp-track"
                  role="progressbar"
                  aria-valuenow={Math.round(xpPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t("profile.xp_progress_aria")}
                >
                  <div className="profile-hero-xp-fill" style={{ width: `${xpPct}%` }} />
                </div>
              </div>
            )}
          </header>

          {/* Schedule — today's tasks, next reminder, upcoming assessments */}
          {!isAdmin && schedule.length > 0 && (
            <div className="profile-schedule">
              <div className="profile-schedule-head">
                <h3 className="profile-schedule-title">{t("calendar:today_schedule")}</h3>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => navigate("/calendar")}>
                  {t("calendar:view_calendar")}
                </button>
              </div>
              <div className="profile-schedule-grid">
                <div className="profile-schedule-card">
                  <span className="profile-schedule-label">{t("calendar:todays_tasks")}</span>
                  {todaysTasks.length === 0 ? (
                    <p className="profile-schedule-empty">{t("calendar:today_schedule_empty")}</p>
                  ) : (
                    todaysTasks.map((s, i) => (
                      <div key={i} className="profile-schedule-item">
                        <i style={{ background: scheduleColor(s.kind) }} />
                        <span>{s.title}</span>
                        <em>{scheduleWhen(s.at)}</em>
                      </div>
                    ))
                  )}
                </div>
                <div className="profile-schedule-card">
                  <span className="profile-schedule-label">{t("calendar:upcoming_tasks")}</span>
                  {upcomingTasks.length === 0 ? (
                    <p className="profile-schedule-empty">{t("calendar:today_schedule_empty")}</p>
                  ) : (
                    upcomingTasks.slice(0, 3).map((s, i) => (
                      <div key={i} className="profile-schedule-item">
                        <i style={{ background: scheduleColor(s.kind) }} />
                        <span>{s.title}</span>
                        <em>{scheduleWhen(s.at)}</em>
                      </div>
                    ))
                  )}
                </div>
                <div className="profile-schedule-card">
                  <span className="profile-schedule-label">{t("calendar:upcoming_assessments")}</span>
                  {upcomingAssessments.length === 0 ? (
                    <p className="profile-schedule-empty">{t("calendar:today_schedule_empty")}</p>
                  ) : (
                    upcomingAssessments.map((s, i) => (
                      <div key={i} className="profile-schedule-item">
                        <i style={{ background: scheduleColor(s.kind) }} />
                        <span>{s.title}</span>
                        <em>{scheduleWhen(s.at)}</em>
                      </div>
                    ))
                  )}
                </div>
                <div className="profile-schedule-card">
                  <span className="profile-schedule-label">{t("calendar:next_reminder")}</span>
                  {!nextReminder ? (
                    <p className="profile-schedule-empty">{t("calendar:today_schedule_empty")}</p>
                  ) : (
                    <div className="profile-schedule-item">
                      <i style={{ background: scheduleColor("REMINDER") }} />
                      <span>{nextReminder.title}</span>
                      <em>{scheduleWhen(nextReminder.at)}</em>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Goals */}
          {!isAdmin && (
            <div className="profile-goals">
              <div className="profile-goal-card">
                <p className="profile-goal-title">{t("profile.current_goal")}</p>
                <h4 className="profile-goal-heading">{t("profile.reach_level", { level: level + 1 })}</h4>
                <p className="profile-goal-sub">
                  {t("profile.xp_earned", { current: xpInLevel, next: xpToNextLevel })}
                </p>
                <div className="profile-goal-bar">
                  <div
                    className="profile-goal-fill profile-goal-fill-xp"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
              <div className="profile-goal-card">
                <p className="profile-goal-title">{t("profile.weekly_goal")}</p>
                <h4 className="profile-goal-heading">{t("profile.solve_weekly", { count: weeklyGoal })}</h4>
                <p className="profile-goal-sub">
                  {t("profile.weekly_completed", { current: weeklySolved, total: weeklyGoal })}
                </p>
                <div className="profile-goal-bar">
                  <div
                    className="profile-goal-fill profile-goal-fill-weekly"
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="profile-tabs" role="tablist">
            {tabs.map((tb) => (
              <button
                key={tb.key}
                type="button"
                role="tab"
                aria-selected={tab === tb.key}
                className={`profile-tab ${tab === tb.key ? "is-active" : ""}`}
                onClick={() => setTab(tb.key)}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="profile-loading" aria-busy="true" aria-label={t("profile.loading_profile")}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton profile-loading-block" />
              ))}
            </div>
          ) : (
            <>
              {/* Overview */}
              {tab === "overview" && (
                <div className="profile-overview-grid">
                  <div className="profile-stack">
                    {!isAdmin && (
                      <Section title={t("profile.coding_stats")}>
                        <div className="profile-stats-grid">
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{problemsSolved}</span>
                            <span className="profile-stat-item-label">{t("profile.solved")}</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{currentStreak}</span>
                            <span className="profile-stat-item-label">{t("profile.streak")}</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{longestStreak}</span>
                            <span className="profile-stat-item-label">{t("profile.best_streak")}</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{acceptanceRate}%</span>
                            <span className="profile-stat-item-label">{t("profile.accuracy")}</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{level}</span>
                            <span className="profile-stat-item-label">{t("profile.level")}</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{totalXp}</span>
                            <span className="profile-stat-item-label">{t("profile.total_xp")}</span>
                          </div>
                        </div>
                      </Section>
                    )}

                    {!isAdmin && (
                      <ActivityCalendar profile={profile} />
                    )}

                    {!isAdmin && skillProgress.length > 0 && (
                      <Section title={t("profile.skill_progress")}>
                        <div className="language-bars">
                          {skillProgress.map((sp) => (
                            <div key={sp.language} className="language-bar-row">
                              <div className="language-bar-header">
                                <span className="language-bar-name">{sp.language}</span>
                                <span className="language-bar-meta">
                                  {t("profile.lang_progress", { solved: sp.problemsSolved, acc: sp.acceptanceRate })}
                                </span>
                              </div>
                              <div className="language-bar-track">
                                <div
                                  className="language-bar-fill"
                                  style={{
                                    width: `${Math.min(sp.acceptanceRate, 100)}%`,
                                    background:
                                      sp.acceptanceRate > 70
                                        ? "var(--color-accent)"
                                        : sp.acceptanceRate > 40
                                          ? "var(--color-warning)"
                                          : "var(--color-error)",
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </Section>
                    )}

                    {!isAdmin && recentActivity.length > 0 && (
                      <Section title={t("dashboard.recent_activity")} bodyClassName="profile-scroll-body">
                        {recentActivity.map((s) => (
                          <div key={s.id} className="profile-recent-item">
                            <div className="profile-recent-item-main">
                              <span className="profile-recent-item-title">{s.problem}</span>
                              <span className="profile-recent-item-meta">{s.language}</span>
                            </div>
                            <span
                              className={`badge ${
                                s.status === "ACCEPTED" ? "badge-success" : "badge-error"
                              }`}
                            >
                              {s.status}
                            </span>
                          </div>
                        ))}
                      </Section>
                    )}

                    {isAdmin && (
                      <Section title={t("profile.admin_account")}>
                        <p className="profile-admin-note">
                          {t("profile.admin_note")}
                        </p>
                      </Section>
                    )}
                  </div>

                  <div className="profile-stack">
                    {!isAdmin && Object.keys(languageBreakdown).length > 0 && (
                      <Section title={t("profile.languages")}>
                        <div className="language-bars">
                          {Object.entries(languageBreakdown).map(([lang, count]) => (
                            <LanguageBar
                              key={lang}
                              label={lang}
                              value={count}
                              total={langTotal}
                              color={langColors[lang] || "var(--color-primary)"}
                            />
                          ))}
                        </div>
                      </Section>
                    )}

                    {!isAdmin && badges.length > 0 && (
                      <Section title={t("profile.recent_badges")}>
                        <div className="profile-badge-chips">
                          {badges.slice(0, 4).map((b) => (
                            <div key={b.badgeCode} className="profile-badge-chip">
                              <span>{getBadgeIcon(b.badgeCode)}</span>
                              <span className="profile-badge-chip-title">{b.title}</span>
                            </div>
                          ))}
                          {badges.length > 4 && (
                            <span className="profile-badge-more">
                              {t("profile.more_count", { count: badges.length - 4 })}
                            </span>
                          )}
                        </div>
                      </Section>
                    )}

                    <Section title={t("profile.info")}>
                      <div className="profile-info-grid">
                        <div className="profile-info-item">
                          <span className="profile-info-label">{t("profile.name")}</span>
                          <span className="profile-info-value">{fullName}</span>
                        </div>
                        <div className="profile-info-item profile-info-item-wide">
                          <span className="profile-info-label">{t("profile.email")}</span>
                          <span className="profile-info-value">{email}</span>
                        </div>
                        <div className="profile-info-item">
                          <span className="profile-info-label">{t("profile.role")}</span>
                          <span className="profile-info-value">{role}</span>
                        </div>
                        <div className="profile-info-item">
                          <span className="profile-info-label">{t("profile.joined")}</span>
                          <span className="profile-info-value">
                            {createdAt
                              ? new Date(createdAt).toLocaleDateString()
                              : "—"}
                          </span>
                        </div>
                        {!isAdmin && (
                          <div className="profile-info-item">
                            <span className="profile-info-label">{t("profile.global_rank")}</span>
                            <span className="profile-info-value">
                              {t("profile.rank_of", { rank, total: totalUsers })}
                            </span>
                          </div>
                        )}
                      </div>
                    </Section>
                  </div>
                </div>
              )}

              {/* Achievements */}
              {tab === "badges" && (
                <div className="profile-tab-panel">
                  {badges.length === 0 && lockedAchievements.length === 0 ? (
                    <EmptyState
                      icon="🏆"
                      text={t("profile.no_badges")}
                      sub={t("profile.no_badges_sub")}
                    />
                  ) : (
                    <>
                      {badges.length > 0 && (
                        <div className="profile-tab-block">
                          <h3 className="section-heading-sm">{t("profile.earned")}</h3>
                          <div className="achievement-grid">
                            {badges.map((b) => (
                              <AchievementCard key={b.badgeCode} badge={b} />
                            ))}
                          </div>
                        </div>
                      )}
                      {(lockedAchievements || []).length > 0 && (
                        <div className="profile-tab-block">
                          <h3 className="section-heading-sm">{t("profile.locked")}</h3>
                          <div className="achievement-grid">
                            {(lockedAchievements || []).map((a, i) => (
                              <AchievementCard
                                key={a.badgeCode || a.code || i}
                                badge={a}
                                locked
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Certificates */}
              {tab === "certificates" && (
                <div className="profile-tab-panel">
                  {certificates.length === 0 && allCertifications.length === 0 ? (
                    <EmptyState
                      icon="📜"
                      text={t("profile.no_certs")}
                      sub={t("profile.no_certs_sub")}
                    />
                  ) : (
                    <>
                      {certificates.length > 0 && (
                        <div className="profile-certificates-list profile-tab-block">
                          {certificates.map((c) => (
                            <CertificateCard
                              key={c.id || c.certificateId}
                              cert={c}
                              onView={setViewCert}
                            />
                          ))}
                        </div>
                      )}
                      {(allCertifications || []).length > 0 && (
                        <div className="profile-tab-block">
                          <h3 className="section-heading-sm">{t("profile.available_certs")}</h3>
                          <div className="profile-certificates-list">
                            {(allCertifications || []).map((c, i) => (
                              <div
                                key={c.id || c.name || i}
                                className="profile-locked-cert"
                              >
                                <span className="profile-locked-cert-icon">
                                  {c.badge || "📜"}
                                </span>
                                <div className="profile-locked-cert-info">
                                  <div className="profile-locked-cert-title">{c.name}</div>
                                  <div className="profile-locked-cert-desc">
                                    {c.description}
                                  </div>
                                </div>
                                {c.requiredProblems > 0 && (
                                  <span className="badge badge-muted">
                                    {t("profile.required_problems", { count: c.requiredProblems })}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Skill Paths */}
              {tab === "skill-paths" && (
                <div className="profile-tab-panel">
                  {skillPaths.length === 0 ? (
                    <EmptyState
                      icon="🛤️"
                      text={t("profile.no_skill_paths")}
                      sub={t("profile.no_skill_paths_sub")}
                    />
                  ) : (
                    <div className="profile-skill-paths-grid">
                      {skillPaths.map((sp) => {
                        const pct =
                          sp.path.totalMilestones > 0
                            ? Math.round(
                                (sp.completedMilestones / sp.path.totalMilestones) * 100
                              )
                            : 0;
                        return (
                          <div
                            key={sp.path.category}
                            className={`skill-path-card ${
                              sp.certificateAwarded ? "certified" : ""
                            }`}
                          >
                            <div className="skill-path-header">
                              <div className="skill-path-icon">{sp.path.icon}</div>
                              <div className="skill-path-info">
                                <h4 className="skill-path-name">{sp.path.name}</h4>
                                <p className="skill-path-milestone-count">
                                  {t("profile.milestone_count", {
                                    current: sp.completedMilestones,
                                    total: sp.path.totalMilestones,
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="skill-path-progress">
                              <div className="skill-path-bar">
                                <div
                                  className="skill-path-bar-fill"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="skill-path-pct">{pct}%</span>
                            </div>
                            <div className="skill-path-milestones">
                              {sp.milestones.map((m, i) => (
                                <div key={i} className="skill-path-milestone">
                                  <span
                                    className={`skill-path-milestone-icon ${
                                      m.completed ? "done" : "pending"
                                    }`}
                                  >
                                    {m.completed ? "✔" : "○"}
                                  </span>
                                  <span
                                    className={`skill-path-milestone-title ${
                                      m.completed ? "done" : ""
                                    }`}
                                  >
                                    {m.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="skill-path-footer">
                              {sp.certificateAwarded ? (
                                <span className="badge badge-success">
                                  🏅 {t("profile.cert_awarded")}
                                </span>
                              ) : (
                                <span className="badge badge-muted">{t("profile.pct_complete", { pct })}</span>
                              )}
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => navigate(`/skill-path/${encodeURIComponent(sp.path.name)}`)}
                              >
                                {pct > 0 ? t("profile.continue") : t("profile.start")}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Assessments */}
              {tab === "assessments" && (
                <div className="profile-tab-panel">
                  {assessmentHistory.length === 0 ? (
                    <EmptyState
                      icon="📋"
                      text={t("profile.no_assessments")}
                      sub={t("profile.no_assessments_sub")}
                    />
                  ) : (
                    <div className="section-card table-wrap">
                      <div className="table-scroll">
                        <table className="table table-hover align-middle mb-0">
                          <thead>
                            <tr>
                              <th>{t("profile.col_assessment")}</th>
                              <th>{t("profile.col_organization")}</th>
                              <th>{t("profile.col_score")}</th>
                              <th>{t("profile.col_solved")}</th>
                              <th>{t("profile.col_status")}</th>
                              <th>{t("profile.col_date")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {assessmentHistory.map((a, i) => (
                              <tr key={a.id || i}>
                                <td className="fw-bold">{a.assessmentName}</td>
                                <td>{a.organizationName}</td>
                                <td className="fw-bold">{a.score}</td>
                                <td>{a.solvedCount}</td>
                                <td>
                                  <span
                                    className={`badge ${
                                      a.status === "SUBMITTED"
                                        ? "badge-success"
                                        : a.status === "IN_PROGRESS"
                                          ? "badge-warning"
                                          : "badge-muted"
                                    }`}
                                  >
                                    {a.status}
                                  </span>
                                </td>
                                <td className="text-muted profile-table-date">
                                  {a.registeredAt
                                    ? new Date(a.registeredAt).toLocaleDateString()
                                    : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Activity */}
              {tab === "activity" && (
                <>
                  <ActivityCalendar profile={profile} showInsights />

                  <div className="profile-overview-grid" style={{ marginTop: "var(--space-5)" }}>
                    <div className="profile-stack">
                      {timelineGroups.length > 0 ? (
                        <Section title={t("profile.activity_timeline")} bodyClassName="profile-scroll-body-lg">
                          <div className="profile-timeline">
                            {timelineGroups.map(([date, items]) => {
                              const d = new Date(date);
                              const day = Number.isNaN(d.getTime()) ? "—" : d.getDate();
                              const month = Number.isNaN(d.getTime())
                                ? ""
                                : d.toLocaleDateString("en-US", { month: "short" });
                              const total = items.reduce((s, a) => s + (a.count || 0), 0);
                              return (
                                <div key={date} className="profile-timeline-day">
                                  <div className="profile-timeline-date">
                                    <div className="profile-timeline-date-day">{day}</div>
                                    <div className="profile-timeline-date-month">{month}</div>
                                  </div>
                                  <div className="profile-timeline-items">
                                    <div className="profile-timeline-item">
                                      <span className="profile-timeline-item-icon">✔</span>
                                      <span className="profile-timeline-item-text">
                                        {t("profile.solved_total", { count: total })}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </Section>
                      ) : (
                        <EmptyState
                          icon="📊"
                          text={t("profile.no_activity")}
                          sub={t("profile.no_activity_sub")}
                        />
                      )}
                    </div>

                    <div className="profile-stack">
                      <Section title={t("profile.lang_stats")}>
                        {Object.keys(languageBreakdown).length === 0 ? (
                          <p className="text-muted mb-0 profile-muted-sm">{t("profile.no_data")}</p>
                        ) : (
                          <div className="language-bars">
                            {Object.entries(languageBreakdown).map(([lang, count]) => (
                              <LanguageBar
                                key={lang}
                                label={lang}
                                value={count}
                                total={langTotal}
                                color={langColors[lang] || "var(--color-primary)"}
                              />
                            ))}
                          </div>
                        )}
                      </Section>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="pm-overlay" onClick={() => setShowEditModal(false)}>
          <div className="pm-dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div className="pm-header">
              <div>
                <div className="pm-kicker">{t("profile.settings")}</div>
                <h2 className="pm-title">{t("profile.edit_profile")}</h2>
              </div>
              <button className="pm-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="pm-body">
              <div className="pm-field mb-3">
                <label className="pm-label">{t("profile.full_name")}</label>
                <input
                  className="form-control"
                  value={editNameValue}
                  onChange={e => setEditNameValue(e.target.value)}
                  placeholder={t("profile.full_name_placeholder")}
                  disabled={savingProfile}
                />
              </div>
              <div className="pm-field mb-3">
                <label className="pm-label">{t("profile.picture")}</label>
                <div className="avatar-upload-row">
                <div className="avatar-upload-preview">
                  <span className="profile-hero-avatar-fallback">{initial}</span>
                  {editAvatarValue && (
                    <img
                      src={editAvatarValue}
                      alt={t("profile.preview_alt")}
                      onError={e => { e.target.style.display = "none"; }}
                    />
                  )}
                </div>
                  <div className="avatar-upload-controls">
                    <input
                      type="file"
                      accept="image/*"
                      id="profile-avatar-input"
                      style={{ display: "none" }}
                      onChange={handleAvatarFile}
                      disabled={savingProfile || uploadingAvatar}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => document.getElementById("profile-avatar-input").click()}
                      disabled={savingProfile || uploadingAvatar}
                    >
                      {uploadingAvatar ? t("profile.uploading") : t("profile.upload")}
                    </button>
                    <span className="pm-hint">{t("profile.image_formats")}</span>
                  </div>
                </div>
                <input
                  className="form-control mt-2"
                  value={editAvatarValue}
                  onChange={e => setEditAvatarValue(e.target.value)}
                  placeholder={t("profile.url_placeholder")}
                  disabled={savingProfile}
                />
              </div>
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>{t("profile.cancel")}</button>
              <button className="btn btn-primary" onClick={saveProfile} disabled={savingProfile}>
                {savingProfile ? t("profile.saving") : t("profile.save_changes")}
              </button>
            </div>
          </div>
        </div>
      )}

      <CertificateModal cert={viewCert} onClose={() => setViewCert(null)} />
    </>
  );
}
