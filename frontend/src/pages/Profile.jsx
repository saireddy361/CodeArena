import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import CertificateModal from "../components/CertificateModal";
import { certifications } from "../api/certificationApi";
import { notify } from "../utils/notify";
import "../components/DashboardCard.css";

const HEATMAP_COLORS = [
  "var(--surface-2)",
  "var(--color-accent-tint)",
  "rgba(34,197,94,0.35)",
  "rgba(34,197,94,0.55)",
  "var(--color-accent)",
];

function getHeatColor(count) {
  if (!count || count <= 0) return HEATMAP_COLORS[0];
  if (count <= 2) return HEATMAP_COLORS[1];
  if (count <= 5) return HEATMAP_COLORS[2];
  if (count <= 10) return HEATMAP_COLORS[3];
  return HEATMAP_COLORS[4];
}

/** Build a GitHub-style 7-row × N-week contribution grid (column-major). */
function generateHeatmapData(activityTimeline) {
  const map = {};
  (activityTimeline || []).forEach((a) => {
    if (a.date) map[a.date] = a.count;
  });

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  // Align start to Sunday so columns are full weeks
  const end = new Date(today);
  const start = new Date(today);
  start.setDate(start.getDate() - 364);
  start.setDate(start.getDate() - start.getDay());

  const days = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    days.push({
      date: key,
      count: map[key] || 0,
      day: cursor.getDay(),
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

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
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="language-bar-row">
      <div className="language-bar-header">
        <span className="language-bar-name">{label}</span>
        <span className="language-bar-meta">
          {value} problem{value !== 1 ? "s" : ""} · {Math.round(pct)}%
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
      {locked && <div className="achievement-locked-hint">Solve more to unlock</div>}
    </div>
  );
}

function CertificateCard({ cert, onView }) {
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
          Preview
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            window.open(certifications.downloadUrl(cert.certificateId), "_blank");
          }}
          title="Download"
        >
          ⬇
        </button>
      </div>
    </div>
  );
}

function EmptyState({ icon, text, sub }) {
  return (
    <div className="section-card">
      <div className="profile-empty">
        <div className="profile-empty-icon">{icon || "📭"}</div>
        <p className="profile-empty-text">{text || "No data yet."}</p>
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

function Heatmap({ data }) {
  return (
    <>
      <div className="profile-heatmap-scroll">
        <div
          className="profile-heatmap"
          style={{ gridTemplateColumns: `repeat(${Math.ceil(data.length / 7)}, 11px)` }}
        >
          {data.map((d) => (
            <div
              key={d.date}
              className="profile-heatmap-cell"
              style={{ background: getHeatColor(d.count) }}
              title={`${d.date}: ${d.count} submission${d.count !== 1 ? "s" : ""}`}
            />
          ))}
        </div>
      </div>
      <div className="profile-heatmap-legend">
        <span>Less</span>
        {HEATMAP_COLORS.map((c, i) => (
          <div key={i} className="profile-heatmap-legend-cell" style={{ background: c }} />
        ))}
        <span>More</span>
      </div>
    </>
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
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [profile, setProfile] = useState({});
  const [tab, setTab] = useState("overview");
  const [viewCert, setViewCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [editAvatarValue, setEditAvatarValue] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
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
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveProfile = useCallback(async () => {
    const trimmed = editNameValue.trim();
    if (!trimmed) {
      notify.error("Name cannot be empty");
      return;
    }
    try {
      setSavingProfile(true);
      const body = { fullName: trimmed };
      if (editAvatarValue) body.avatarUrl = editAvatarValue;
      await api.put("/profile", body);
      setProfile(prev => ({ ...prev, fullName: trimmed, avatarUrl: editAvatarValue || prev.avatarUrl }));
      setUser(prev => ({ ...prev, fullName: trimmed, avatarUrl: editAvatarValue || prev.avatarUrl }));
      setShowEditModal(false);
      notify.success("Profile updated successfully");
    } catch (err) {
      notify.error("Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  }, [editNameValue, editAvatarValue, profile]);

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
  const heatmapData = useMemo(
    () => generateHeatmapData(activityTimeline),
    [activityTimeline]
  );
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

  const tabs = isAdmin
    ? [{ key: "overview", label: "Overview" }]
    : [
        { key: "overview", label: "Overview" },
        { key: "badges", label: `Achievements (${badges.length})` },
        { key: "certificates", label: `Certificates (${certificates.length})` },
        { key: "skill-paths", label: "Skill Paths" },
        { key: "assessments", label: "Assessments" },
        { key: "activity", label: "Activity" },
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
                  {initial}
                </div>
                <div className="profile-hero-info">
                  <div className="profile-hero-name-wrap">
                    <h1 className="profile-hero-name">{loading ? "Loading…" : fullName}</h1>
                    {!loading && (
                      <button
                        className="profile-edit-btn"
                        onClick={() => { setEditNameValue(fullName); setEditAvatarValue(profile.avatarUrl || ""); setShowEditModal(true); }}
                        title="Edit profile"
                        aria-label="Edit profile"
                      >
                        ✎
                      </button>
                    )}
                  </div>
                  <p className="profile-hero-email">{loading ? "—" : email}</p>
                  <div className="profile-hero-tags">
                    <span className="badge badge-primary">{role}</span>
                    {!isAdmin && <span className="badge badge-info">Lv {level}</span>}
                    {!isAdmin && (
                      <span className="badge badge-success">{totalXp} XP</span>
                    )}
                    {!isAdmin && rank > 0 && (
                      <span className="badge badge-warning">Rank #{rank}</span>
                    )}
                  </div>
                </div>
              </div>

              {!isAdmin && (
                <div className="profile-hero-stats">
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{problemsSolved}</span>
                    <span className="profile-hero-stat-label">Solved</span>
                  </div>
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{currentStreak}d</span>
                    <span className="profile-hero-stat-label">Streak</span>
                  </div>
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{acceptanceRate}%</span>
                    <span className="profile-hero-stat-label">Accuracy</span>
                  </div>
                  <div className="profile-hero-stat">
                    <span className="profile-hero-stat-value">{longestStreak}d</span>
                    <span className="profile-hero-stat-label">Best</span>
                  </div>
                </div>
              )}
            </div>

            {!isAdmin && (
              <div className="profile-hero-xp">
                <div className="profile-hero-xp-header">
                  <span className="profile-hero-xp-label">
                    Level {level} · {totalXp} Total XP
                  </span>
                  <span className="profile-hero-xp-text">
                    {xpToNextLevel > 0
                      ? `${xpInLevel} / ${xpToNextLevel} XP to Level ${level + 1}`
                      : "Max level"}
                  </span>
                </div>
                <div
                  className="profile-hero-xp-track"
                  role="progressbar"
                  aria-valuenow={Math.round(xpPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="XP progress"
                >
                  <div className="profile-hero-xp-fill" style={{ width: `${xpPct}%` }} />
                </div>
              </div>
            )}
          </header>

          {/* Goals */}
          {!isAdmin && (
            <div className="profile-goals">
              <div className="profile-goal-card">
                <p className="profile-goal-title">Current Goal</p>
                <h4 className="profile-goal-heading">Reach Level {level + 1}</h4>
                <p className="profile-goal-sub">
                  {xpInLevel} / {xpToNextLevel} XP earned
                </p>
                <div className="profile-goal-bar">
                  <div
                    className="profile-goal-fill profile-goal-fill-xp"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
              <div className="profile-goal-card">
                <p className="profile-goal-title">Weekly Goal</p>
                <h4 className="profile-goal-heading">Solve {weeklyGoal} Problems</h4>
                <p className="profile-goal-sub">
                  {weeklySolved} / {weeklyGoal} completed this week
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
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={`profile-tab ${tab === t.key ? "is-active" : ""}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="profile-loading" aria-busy="true" aria-label="Loading profile">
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
                      <Section title="Coding Statistics">
                        <div className="profile-stats-grid">
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{problemsSolved}</span>
                            <span className="profile-stat-item-label">Solved</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{currentStreak}</span>
                            <span className="profile-stat-item-label">Streak</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{longestStreak}</span>
                            <span className="profile-stat-item-label">Best Streak</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{acceptanceRate}%</span>
                            <span className="profile-stat-item-label">Accuracy</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{level}</span>
                            <span className="profile-stat-item-label">Level</span>
                          </div>
                          <div className="profile-stat-item">
                            <span className="profile-stat-item-value">{totalXp}</span>
                            <span className="profile-stat-item-label">Total XP</span>
                          </div>
                        </div>
                      </Section>
                    )}

                    {!isAdmin && (
                      <Section title="Contribution Graph">
                        <Heatmap data={heatmapData} />
                      </Section>
                    )}

                    {!isAdmin && skillProgress.length > 0 && (
                      <Section title="Skill Progress">
                        <div className="language-bars">
                          {skillProgress.map((sp) => (
                            <div key={sp.language} className="language-bar-row">
                              <div className="language-bar-header">
                                <span className="language-bar-name">{sp.language}</span>
                                <span className="language-bar-meta">
                                  {sp.problemsSolved} solved · {sp.acceptanceRate}% acc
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
                      <Section title="Recent Activity" bodyClassName="profile-scroll-body">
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
                      <Section title="Admin account">
                        <p className="profile-admin-note">
                          Admin profiles show account details only. Coding stats, XP, and
                          achievements are available on learner accounts.
                        </p>
                      </Section>
                    )}
                  </div>

                  <div className="profile-stack">
                    {!isAdmin && Object.keys(languageBreakdown).length > 0 && (
                      <Section title="Languages">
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
                      <Section title="Recent Badges">
                        <div className="profile-badge-chips">
                          {badges.slice(0, 4).map((b) => (
                            <div key={b.badgeCode} className="profile-badge-chip">
                              <span>{getBadgeIcon(b.badgeCode)}</span>
                              <span className="profile-badge-chip-title">{b.title}</span>
                            </div>
                          ))}
                          {badges.length > 4 && (
                            <span className="profile-badge-more">
                              +{badges.length - 4} more
                            </span>
                          )}
                        </div>
                      </Section>
                    )}

                    <Section title="Profile Info">
                      <div className="profile-info-grid">
                        <div className="profile-info-item">
                          <span className="profile-info-label">Name</span>
                          <span className="profile-info-value">{fullName}</span>
                        </div>
                        <div className="profile-info-item profile-info-item-wide">
                          <span className="profile-info-label">Email</span>
                          <span className="profile-info-value">{email}</span>
                        </div>
                        <div className="profile-info-item">
                          <span className="profile-info-label">Role</span>
                          <span className="profile-info-value">{role}</span>
                        </div>
                        <div className="profile-info-item">
                          <span className="profile-info-label">Joined</span>
                          <span className="profile-info-value">
                            {createdAt
                              ? new Date(createdAt).toLocaleDateString()
                              : "—"}
                          </span>
                        </div>
                        {!isAdmin && (
                          <div className="profile-info-item">
                            <span className="profile-info-label">Global Rank</span>
                            <span className="profile-info-value">
                              #{rank} of {totalUsers}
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
                      text="No achievements yet."
                      sub="Solve problems to earn badges and achievements!"
                    />
                  ) : (
                    <>
                      {badges.length > 0 && (
                        <div className="profile-tab-block">
                          <h3 className="section-heading-sm">Earned</h3>
                          <div className="achievement-grid">
                            {badges.map((b) => (
                              <AchievementCard key={b.badgeCode} badge={b} />
                            ))}
                          </div>
                        </div>
                      )}
                      {(lockedAchievements || []).length > 0 && (
                        <div className="profile-tab-block">
                          <h3 className="section-heading-sm">Locked</h3>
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
                      text="No certificates yet."
                      sub="Complete skill paths and challenges to earn certificates."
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
                          <h3 className="section-heading-sm">Available Certifications</h3>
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
                                    {c.requiredProblems} problems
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
                      text="No skill paths available."
                      sub="Skill paths help you master specific technologies step by step."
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
                                  {sp.completedMilestones} / {sp.path.totalMilestones}{" "}
                                  Milestones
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
                                  🏅 Certificate Awarded
                                </span>
                              ) : (
                                <span className="badge badge-muted">{pct}% complete</span>
                              )}
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => navigate(`/skill-path/${encodeURIComponent(sp.path.name)}`)}
                              >
                                {pct > 0 ? "Continue →" : "Start →"}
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
                      text="No assessment history."
                      sub="Take assessments to showcase your skills to employers."
                    />
                  ) : (
                    <div className="section-card table-wrap">
                      <div className="table-scroll">
                        <table className="table table-hover align-middle mb-0">
                          <thead>
                            <tr>
                              <th>Assessment</th>
                              <th>Organization</th>
                              <th>Score</th>
                              <th>Solved</th>
                              <th>Status</th>
                              <th>Date</th>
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
                <div className="profile-overview-grid">
                  <div className="profile-stack">
                    {timelineGroups.length > 0 ? (
                      <Section title="Activity Timeline" bodyClassName="profile-scroll-body-lg">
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
                                      Solved <strong>{total}</strong> problem
                                      {total !== 1 ? "s" : ""}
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
                        text="No activity yet."
                        sub="Start solving problems to see your activity here."
                      />
                    )}

                    <Section title="Contribution Graph">
                      <Heatmap data={heatmapData} />
                    </Section>
                  </div>

                  <div className="profile-stack">
                    <Section title="Language Stats">
                      {Object.keys(languageBreakdown).length === 0 ? (
                        <p className="text-muted mb-0 profile-muted-sm">No data yet.</p>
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
                <div className="pm-kicker">Settings</div>
                <h2 className="pm-title">Edit Profile</h2>
              </div>
              <button className="pm-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="pm-body">
              <div className="pm-field mb-3">
                <label className="pm-label">Full Name</label>
                <input
                  className="form-control"
                  value={editNameValue}
                  onChange={e => setEditNameValue(e.target.value)}
                  placeholder="Your full name"
                  disabled={savingProfile}
                />
              </div>
              <div className="pm-field mb-3">
                <label className="pm-label">Profile Picture URL (optional)</label>
                <input
                  className="form-control"
                  value={editAvatarValue}
                  onChange={e => setEditAvatarValue(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  disabled={savingProfile}
                />
                {editAvatarValue && (
                  <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
                    <img
                      src={editAvatarValue}
                      alt="Preview"
                      style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }}
                      onError={e => { e.target.style.display = "none"; }}
                    />
                    <span className="pm-hint">Preview</span>
                  </div>
                )}
              </div>
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveProfile} disabled={savingProfile}>
                {savingProfile ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      <CertificateModal cert={viewCert} onClose={() => setViewCert(null)} />
    </>
  );
}
