# CodeArena Frontend Audit Report

**Date:** 2026-07-26  
**Auditor:** Senior Staff Frontend Engineer  
**Scope:** Complete frontend codebase audit (React + Vite + Bootstrap + Framer Motion)

---

## Executive Summary

The CodeArena frontend is a feature-complete application with all major modules implemented (Auth, Dashboard, Problems, Judge0 Integration, Assessments, Contests, Leaderboards, Organizations, Admin Panel). However, the UI has significant **inconsistencies**, **layout bugs**, **responsive breakage**, and **technical debt** that prevent it from feeling like a polished, production-ready SaaS product.

**Current State:** ~75% browser zoom required for correct appearance  
**Target State:** 100% browser zoom across 1920→Mobile without `transform: scale`

---

## 📐 Layout Issues

### 1. Overflow & Clipping
| Location | Issue | Severity |
|----------|-------|----------|
| `Landing.jsx` | `.landing-shell.auth-open .landing-main` uses `width: calc(100% - 420px)` — breaks on mobile/small screens | High |
| `AuthLayout.jsx` | Left panel `flex: 1 1 60%` with fixed `min-width: 0` missing — causes horizontal overflow on resize | High |
| `ProblemDetails.jsx` | `.problem-editor-wrap` uses absolute positioning hacks; Monaco editor can exceed viewport | High |
| `Sandbox.jsx` | `.sandbox-editor-pane` has fixed `height: min(62vh, 720px)` — doesn't adapt to container | Medium |
| `Dashboard.jsx` | `.page-content` uses inline styles with `max-width` missing; content spills on ultra-wide | Medium |
| `AuthLayout.css` | `.auth-left-content` max-width 720px but container can shrink below — cards overflow | Medium |

### 2. Incorrect Spacing System
| Issue | Files Affected |
|-------|----------------|
| Inline `style={{ marginBottom: 20 }}`, `gap: 12`, `padding: 28px 32px` scattered everywhere instead of using CSS variables from `theme.css` | `Layout.jsx`, `Dashboard.jsx`, `Problems.jsx`, `ProblemDetails.jsx`, `Sandbox.jsx`, `Landing.jsx`, `AuthLayout.jsx` |
| Mixing `rem`, `px`, and raw numbers inconsistently | All page components |
| Custom utility classes (`.mt-4`, `.mb-3`, `.d-flex`, `.gap-3`) duplicating Bootstrap but with different values | Throughout |

### 3. Broken Grids
| Location | Problem |
|----------|---------|
| `Dashboard.jsx` | `.stat-grid` uses `grid-template-columns: repeat(auto-fill, minmax(160px, 1fr))` — cards squish below 160px |
| `Landing.jsx` | `.landing-feature-grid` uses `repeat(3, 1fr)` and `repeat(4, 1fr)` with no responsive fallback until 1200px |
| `Assessments.jsx` | `.asmt-grid` no explicit columns — relies on CSS grid auto-flow |
| `ProblemDetails.jsx` | Three-panel layout uses % widths with hardcoded min/max; breaks at 992px |

### 4. Overlapping Components
| Location | Issue |
|----------|-------|
| `Landing.jsx` | `.floating-widgets`, `.dashboard-cards`, `.ai-review-panel` all use `position: absolute` with `%` coordinates — overlap on resize |
| `AuthLayout.jsx` | Same floating widgets copied from Landing — same overlap issues |
| `ProblemDetails.jsx` | `.problem-splitter-h` and `.problem-splitter-v` z-index conflicts with editor content |

### 5. Inconsistent Heights
| Component | Issue |
|-----------|-------|
| Navbar | 64px hardcoded (`--nav-h`) but `Layout.css` uses `calc(100vh - var(--nav-h))` — breaks on mobile navbar collapse |
| Sidebar | Fixed `var(--sidebar-w): 248px` — collapses to 72px at 900px but text hides abruptly |
| Problem editor | `.asmt-editor-main` flex:1 with `min-height: 200px` — Monaco doesn't fill correctly in nested flex |

---

## 🎨 Component Issues

### 1. Duplicate/Inconsistent Components
| Component | Duplicates Found | Inconsistencies |
|-----------|------------------|-----------------|
| **Button** | `btn` (theme.css), `.neu-stat-card` (DashboardCard.css), `.landing-btn`, `.auth-submit`, `.editor_btn`, `.sandbox-actions .btn` | 8+ visual variants, different border-radius (4px, 8px, 10px, 12px, full), different shadows, different hover transforms |
| **Card** | `.card` (theme.css), `.neu-stat-card`, `.section-card`, `.asmt-card`, `.hint-card`, `.testcase-card`, `.dashboard-card`, `.landing-feature-card`, `.auth-card-glass`, `.sandbox-program-row` | 10+ card styles with different radii (8px, 10px, 12px, 16px), shadows, borders |
| **Input** | `.input-field` (theme.css), `.auth-input`, `.form-control` (Bootstrap), `.sandbox-toolbar input`, `.sandbox-terminal-input` | Different heights (44px, 48px, 56px), different focus states, different border radii |
| **Badge** | `.badge` (theme.css), `.asmt-badge`, `.testcase-badge`, `.sandbox-lang-chip`, `.sandbox-status-pill` | Different padding, radii, font sizes |
| **Modal** | `ConfirmModal`, `SubmissionResultModal`, `ProblemModal`, `.asmt-warn-modal` | Different backdrops, animations, sizing |

### 2. Inconsistent Shadows
| Shadow Token | Used In | Actual Values (Light) |
|--------------|---------|----------------------|
| `--shadow-xs` | theme.css only | `0 1px 2px rgba(15,23,42,0.04)` |
| `--shadow-sm` | theme.css, layout.css, DashboardCard.css | `0 1px 3px rgba(15,23,42,0.06), 0 1px 2px rgba(15,23,42,0.04)` |
| `--shadow-md` | theme.css, Landing.jsx inline | `0 4px 16px rgba(15,23,42,0.08)` |
| `--shadow-lg` | theme.css, AuthLayout.css | `0 8px 32px rgba(15,23,42,0.12)` |
| **Inline** | Landing.jsx, AuthLayout.jsx, Sandbox.jsx | Raw `box-shadow: 0 8px 24px rgba(91,108,250,0.4)` etc. |

**Result:** No visual cohesion; cards at same elevation look different.

### 3. Inconsistent Border Radius
| Radius Token | Value | Components Using |
|--------------|-------|------------------|
| `--radius-xs` | 4px | theme.css only |
| `--radius-sm` | 8px | theme.css, some buttons |
| `--radius-md` | 12px | theme.css (inputs, buttons), AuthLayout |
| `--radius-lg` | 16px | theme.css (cards), Landing, AuthLayout |
| `--radius-xl` | 24px | theme.css (hero cards) |
| **Hardcoded** | 8px, 10px, 12px, 14px, 16px | Scattered everywhere |

### 4. Inconsistent Typography
| Element | Variations Found |
|---------|------------------|
| Page Title | `clamp(1.55rem, 2.4vw, 1.9rem)`, `var(--hero-size)`, `1.35rem`, `1.15rem`, `h1` default |
| Card Title | `var(--card-title-size)` (20px), `1.05rem`, `0.95rem`, `0.88rem`, `0.78rem` |
| Body Text | `var(--body-size)` (16px), `0.92rem`, `0.88rem`, `0.85rem`, `0.75rem` |
| Mono/Code | `var(--font-mono)`, `'JetBrains Mono'`, `'Fira Code'`, `ui-monospace`, `Consolas` — mixed |

### 5. Button Chaos
```
.btn (theme.css)           → 8 variants, proper design system
.neu-stat-card (link)      → styled as card but acts as button
.landing-btn               → copies .btn but different padding
.auth-submit               → custom gradient, own hover/active
.editor-btn                → run/submit specific, different sizing
.sandbox-actions .btn      → btn-run primary, btn-outline-secondary copies
.asmt-editor-toolbar .btn  → bootstrap .btn used directly
```
**Total unique button styles: 12+**

---

## 📱 Responsiveness Audit

### Breakpoint Coverage
| Breakpoint | Theme.css Token | Pages Tested | Status |
|------------|-----------------|--------------|--------|
| 1920px | `--bp-3xl` | None | ❌ Untested |
| 1600px | — | None | ❌ Untested |
| 1536px | — | None | ❌ Untested |
| 1440px | `--bp-2xl` | Landing, AuthLayout | ⚠️ Partial |
| 1366px | — | None | ❌ Untested |
| 1280px | `--bp-xl` | Landing, Dashboard | ⚠️ Partial |
| 1024px | `--bp-lg` | Most pages | ⚠️ Breaks |
| 768px | `--bp-md` | Most pages | ❌ Broken |
| Mobile (<640px) | `--bp-sm` | All pages | ❌ Severely Broken |

### Specific Responsive Failures

#### Landing Page (`Landing.jsx` + `landing.css`)
- **1920px:** Hero grid `1.1fr 0.9fr` leaves huge gaps; floating widgets positioned at `%` drift
- **1440px:** Works "okay" but only at 75% browser zoom
- **1280px:** `.landing-feature-grid` 3-col → 2-col at 1200px (late)
- **1024px:** Nav links hidden, but hero visual still tries to show editor — overflow
- **768px:** Floating widgets hidden via `display: none` (good), but editor showcase still too wide
- **Mobile:** Auth panel slides in but `.landing-main` width calc breaks; editor tabs overflow

#### Auth Pages (`AuthLayout.jsx` + `AuthLayout.css`)
- **1200px+:** Split view works but left panel `flex: 1 1 60%` with editor inside — editor gets squished
- **992px:** Left panel becomes 50vh fixed height; editor hidden entirely (`display: none`)
- **640px:** Padding reduced but form inputs still 100% width — OK
- **Critical:** Floating widgets and dashboard cards use absolute positioning with `%` — **completely broken on resize**

#### Dashboard (`Dashboard.jsx`)
- **1440px:** Stat grid 8 cards → 4 per row, OK
- **1024px:** Sidebar collapses to 72px but `.page-content` padding still 32px — wasted space
- **768px:** Stats stack to 2-col but cards too wide; recent submissions table horizontal scroll
- **Mobile:** Navbar + Sidebar both present — double navigation, no hamburger menu

#### Problems Page (`Problems.jsx`)
- **1280px:** Table fits with 8 columns
- **1024px:** Topics column wraps badly; action button squished
- **768px:** Table becomes horizontally scrollable but container doesn't constrain
- **Mobile:** Search + 3 filter dropdowns stack vertically — huge vertical space

#### Problem Details (`ProblemDetails.jsx`)
- **1440px:** Three-panel (desc | editor | tests) works
- **1280px:** Editor pane min-width 260px forces horizontal scroll on body
- **1024px:** Vertical stack but problem description max-height 38vh — too small
- **768px:** Monaco editor `height: 100%` in flex child with `min-height: 0` missing — **editor collapses to 0**

#### Sandbox (`Sandbox.jsx`)
- **1440px:** Saved panel sidebar (280px) + editor + terminal — OK
- **1100px:** Grid switches to 1-col but sidebar still renders — wastes space
- **960px:** Editor pane `height: min(52vh, 480px)` — terminal gets squeezed
- **Mobile:** Toolbar wraps but select + input + buttons all on one line → overflow

#### Assessments (`Assessments.jsx` + `assessment.css`)
- **960px:** `.asmt-arena-body` flex-direction: column — but `.asmt-problem-pane` max-height 30vh too small
- **Mobile:** Problem nav becomes horizontal scroll — good, but tabs too small to tap

#### Contest Pages (`contest/*.jsx`)
- **Not audited in detail** — likely similar issues to Assessments

#### Admin Pages (`AdminDashboard.jsx`, `Manage*.jsx`)
- **1280px+:** Basic stat cards work
- **1024px:** Tables overflow; no responsive table pattern
- **Mobile:** Completely unusable — horizontal scroll on page level

---

## 🧩 Reusable Component Audit

| Component | File | Issues |
|-----------|------|--------|
| **Button** | theme.css (`.btn`), DashboardCard.css (link as button) | 12+ variants, no single source of truth |
| **Input** | theme.css (`.input-field`), AuthLayout (`.auth-input`), Sandbox | 4+ implementations |
| **Card** | theme.css (`.card`), DashboardCard.css, Landing, AuthLayout, Assessments | 10+ variants |
| **Navbar** | Navbar.jsx + layout.css | Fixed height, no mobile menu, user dropdown broken on mobile |
| **Sidebar** | Sidebar.jsx + layout.css | Collapses at 900px but text hides abruptly; no overlay/drawer on mobile |
| **Modal** | ConfirmModal, SubmissionResultModal, ProblemModal | Different backdrops, animations, sizes |
| **Dropdown** | None (native select only) | No custom dropdown component |
| **Toast** | react-toastify (configured in main.jsx) | Theme sync works but positions fixed |
| **Avatar** | Inline in Navbar, Profile, AuthLayout | No shared component |
| **StatCard** | StatCard.jsx + DashboardCard.css | Good but `.neu-stat-card` duplicates |
| **Search** | SearchBar.jsx | Minimal, no debounce, no clear button |
| **ThemeToggle** | ThemeToggle.jsx | Works but duplicated in Landing nav and AuthLayout |
| **Layout** | Layout.jsx, Navbar, Sidebar | No responsive drawer pattern |

---

## 📄 Page-by-Page Issues Summary

### 1. Landing Page
**Critical:**
- Floating widgets use absolute `%` positioning — overlap on any resize
- Editor showcase is a massive hardcoded replica — not responsive
- Auth panel slide-in breaks layout width calculation
- Grid breakpoints only at 1200px and 992px — misses 1440, 1024, 768 properly

**High:**
- Mouse parallax tracking on background — performance cost, disabled on mobile anyway
- Duplicate code symbols/data with AuthLayout
- Hero CTA buttons: 3 primary actions competing

### 2. Login / Register / Forgot Password
**Critical:**
- AuthLayout left panel contains full VS Code editor replica — **heavy, not responsive**
- Floating widgets duplicated from Landing — same overlap bugs
- Form uses mix of `.auth-input`, `.form-control`, `.input-wrapper` — inconsistent
- Password strength meter + requirements only on Register — good UX but inconsistent

**High:**
- Google auth button iframe sizing issues (`google-btn-host > div`)
- OTP input `letter-spacing: 0.35em` — breaks on mobile zoom
- No "remember me", no social login fallback UI

### 3. Dashboard
**Critical:**
- Imports `Navbar` + `Sidebar` directly instead of using `Layout` component — **duplication**
- Uses `.neu-stat-card` (link-styled) + inline stat grid — two patterns
- Language usage list uses `<ul>` with inline styles — not a component
- Recent submissions table: raw `<table>` with Bootstrap classes — no DataTable component

**High:**
- Level/XP progress bar inline styles — should be component
- Badge chips inline styles
- Quick actions: 5 buttons wrapping — no responsive grouping

### 4. Problems List
**Critical:**
- No `Layout` component — imports Navbar/Sidebar directly
- SearchBar + 3 FilterBars in header — no mobile collapse
- Table has 8 columns — no horizontal scroll container, no column hiding
- Status badges use Bootstrap `.badge` classes — not design system

**High:**
- Pagination missing entirely
- Empty state: "No problems match." — no illustration, no CTA

### 5. Problem Details (Monaco Editor)
**Critical:**
- Three-panel layout with custom splitters — **complex, buggy resize logic**
- Monaco editor `height: 100%` in flex child without `min-height: 0` — **collapses on mobile**
- Vertical splitter drags bottom panel but saves to localStorage on every move — perf
- Test case cards: `TestCaseCard` component but styles in problem.css — duplication
- Tabs (Description/Hints/Editorial) — custom implementation, no keyboard nav

**High:**
- Custom input textarea in terminal — duplicates sandbox terminal logic
- Run/Submit buttons duplicated in editor toolbar AND bottom actions
- Hint unlock flow: button shows "Unlocking…" but no loading spinner component

### 6. Monaco Editor Wrapper
**Critical:**
- `CodeEditor.jsx` exists but **not used** in ProblemDetails or Sandbox — both inline `<Editor>`
- No shared editor config — each page duplicates options
- Theme sync: `useAppTheme` hook in Sandbox but ProblemDetails uses hardcoded `"vs-dark"`

### 7. Leaderboard
**Critical:**
- Imports Navbar/Sidebar directly — no Layout
- Filter buttons (Global/Weekly/Language) + 2 selects in flex row — wraps badly
- Table has 10 columns — **unusable on <1200px**
- No pagination, no virtualization
- `toLocaleString()` for numbers but no i18n context

### 8. Contest Pages
**Not fully audited** — but `contest.css` exists with similar patterns to `assessment.css`
- Likely same three-panel layout issues as ProblemDetails
- ContestLobby, ContestArena, ContestLeaderboard, ContestResults all separate

### 9. Assessment Pages
**Critical:**
- AssessmentArena: three-panel (nav | problem | editor) — same splitter issues
- CreateAssessment: massive form with problem picker modal — ProblemModal duplicates ProblemDetails logic
- HostDashboard: real-time updates via polling — no WebSocket, potential perf issues
- WaitingRoom: countdown timer, participant list — no empty states

### 10. Profile
**High:**
- Uses Layout component ✅
- But table for profile fields — not a card grid
- Badges: `.badge-chip` inline styles — not design system
- No avatar upload, no settings tabs

### 11. Admin Pages
**Critical:**
- AdminDashboard: stat cards use `StatCard` component ✅ but buttons are raw Bootstrap
- ManageProblems: DataTable with inline edit — complex, no column resize
- ManageUsers: Table with role badge, status — no search/filter/pagination visible
- ManageSubmissions: Table with code view modal — ProblemModal reused

### 12. Sandbox (Online Compiler)
**Critical:**
- **Best page architecturally** — uses Layout, has keyboard shortcuts, save/load
- But: editor pane fixed height `min(62vh, 720px)` — doesn't fill
- Terminal: single interactive terminal (good UX) but input row duplicates ProblemDetails
- Saved programs sidebar: slide-in panel — good but z-index issues when maximized
- Maximize mode: adds `body.sandbox-maximized` class — global side effect

---

## 🔧 Technical Debt & Code Quality

### CSS Architecture Problems
1. **Three CSS systems coexisting:**
   - `theme.css` — comprehensive design tokens (good)
   - `layout.css` — legacy variables (`--neu-bg`, `--primary`, `--radius`) + component styles
   - Page-specific CSS (`landing.css`, `problem.css`, `sandbox.css`, `assessment.css`, `contest.css`) — each redefines components

2. **Import order mess:**
   ```jsx
   // main.jsx
   import "./styles/theme.css";
   import "./index.css";
   import "./styles/layout.css";  // overrides theme.css variables!
   
   // Landing.jsx
   import "../styles/landing.css";  // imports theme.css again via @import
   import "../styles/theme.css";    // duplicate
   ```

3. **CSS-in-JS via inline styles everywhere:**
   - `style={{ width: \`${leftPct}%\` }}`
   - `style={{ height: \`${bottomPx}px\` }}`
   - `style={{ "--mouse-x": mousePos.x * 100 }}`

### React Patterns Issues
1. **No shared Layout wrapper** — `Navbar` + `Sidebar` imported in 15+ pages
2. **Massive components** — `ProblemDetails.jsx` 33KB, `Sandbox.jsx` 33KB, `AuthLayout.jsx` 17KB
3. **State colocation problems** — `ProblemDetails` has 25+ `useState` calls
4. **No custom hooks for shared logic** — `runCode`, `finishWithInput`, `callJudge` duplicated
5. **localStorage reads in render** — `readUserSplit` called during render in ProblemDetails
6. **No error boundaries** — Monaco load failure crashes page

### Accessibility Gaps
| Issue | Locations |
|-------|-----------|
| Missing `aria-label` on icon-only buttons | ThemeToggle, editor toolbar, sandbox actions |
| No focus trap in modals | ConfirmModal, SubmissionResultModal |
| Custom splitters not keyboard accessible | ProblemDetails horizontal/vertical |
| Tables missing `<caption>` | Leaderboard, Dashboard, Problems |
| Form inputs not always linked to labels | AuthLayout floating labels use CSS-only |
| No skip-to-main-content | All pages |
| Color-only status indication | Badges, test case pass/fail |

### Performance Concerns
1. **Landing page:** 25 particles + 8 code symbols + 3 blobs + mesh gradient — all animated continuously
2. **AuthLayout:** Same animations + full editor replica — heavy for login page
3. **Monaco:** Loaded on ProblemDetails, Sandbox, AssessmentArena — no code splitting
4. **No React.memo** on list items (Problems, Leaderboard, Submissions)
5. **No virtualization** for long tables (Leaderboard 100+ rows, Submissions)

---

## 🎯 Priority Fix Order

### Priority 1: Broken UI (Do First)
| # | Issue | Files | Effort |
|---|-------|-------|--------|
| 1 | Fix horizontal overflow on all pages at 100% zoom | `index.css`, `layout.css`, all page CSS | 2 days |
| 2 | Fix Monaco editor collapse on mobile | `ProblemDetails.jsx`, `Sandbox.jsx`, `AssessmentArena.jsx` | 1 day |
| 3 | Fix responsive navbar (hamburger + drawer) | `Navbar.jsx`, `Layout.jsx`, `layout.css` | 1 day |
| 4 | Fix sidebar mobile drawer | `Sidebar.jsx`, `Layout.jsx`, `layout.css` | 1 day |
| 5 | Remove absolute-positioned floating widgets from Landing/Auth | `Landing.jsx`, `AuthLayout.jsx`, CSS | 1 day |
| 6 | Fix table horizontal scroll containers | `Problems.jsx`, `Leaderboard.jsx`, `Dashboard.jsx`, Admin pages | 1 day |
| 7 | Fix three-panel layout responsive stack | `ProblemDetails.jsx`, `ProblemDetails.css`, `AssessmentArena.jsx` | 2 days |

### Priority 2: Consistency (Do Second)
| # | Issue | Files | Effort |
|---|-------|-------|--------|
| 1 | Consolidate Button to single component | Create `Button.jsx`, replace 12+ variants | 2 days |
| 2 | Consolidate Card to single component | Create `Card.jsx`, replace 10+ variants | 1 day |
| 3 | Consolidate Input to single component | Create `Input.jsx` with floating label, replace 4+ variants | 1 day |
| 4 | Consolidate Badge to single component | Create `Badge.jsx`, replace 5+ variants | 0.5 day |
| 5 | Use theme.css spacing/radius/tokens everywhere | Remove inline styles, hardcoded values | 2 days |
| 6 | Single Layout component for all authenticated pages | `Layout.jsx` wrapper, remove direct Navbar/Sidebar imports | 1 day |

### Priority 3: UX Polish (Do Third)
| # | Issue | Effort |
|---|-------|--------|
| 1 | Loading skeletons for all data-fetching pages | 1 day |
| 2 | Empty states with illustrations + CTAs | 1 day |
| 3 | Hover/focus/active states unified | 1 day |
| 4 | Toast notifications for all async actions | 0.5 day |
| 5 | Keyboard shortcuts help modal (Ctrl+/) | 0.5 day |
| 6 | Transition animations (200-300ms) for panel resize, tab switch | 1 day |

### Priority 4: Visual Polish (Do Last)
| # | Issue | Effort |
|---|-------|--------|
| 1 | Glassmorphism cards where appropriate (auth, modals) | 1 day |
| 2 | Soft shadows elevation system (5 levels) | 0.5 day |
| 3 | Smooth Framer Motion page transitions | 1 day |
| 4 | Better visual hierarchy (typography scale, spacing) | 1 day |
| 5 | Modern SaaS aesthetic — subtle gradients, premium feel | 1 day |

---

## 📋 Files to Modify (Priority Order)

### Core System Files
1. `/src/styles/theme.css` — **Source of truth** (already good, extend only)
2. `/src/styles/layout.css` — Fix navbar/sidebar responsive, remove legacy vars
3. `/src/index.css` — Keep minimal reset only
4. `/src/main.jsx` — Fix CSS import order
5. `/src/components/Layout.jsx` — Make it the single layout wrapper
6. `/src/components/Navbar.jsx` — Add mobile menu
7. `/src/components/Sidebar.jsx` — Add mobile drawer

### New Shared Components (Create)
8. `/src/components/ui/Button.jsx` — Single button system
9. `/src/components/ui/Card.jsx` — Single card system
10. `/src/components/ui/Input.jsx` — Single input system
11. `/src/components/ui/Badge.jsx` — Single badge system
12. `/src/components/ui/Modal.jsx` — Single modal system
13. `/src/components/ui/Table.jsx` — Responsive table wrapper
14. `/src/components/ui/Spinner.jsx` — Unified loading
15. `/src/components/ui/EmptyState.jsx` — Unified empty state
16. `/src/components/ui/Avatar.jsx` — Unified avatar
17. `/src/components/ui/Dropdown.jsx` — Custom dropdown

### Page Fixes (In Order)
18. `/src/pages/Landing.jsx` + `/src/styles/landing.css` — Remove floating widgets, fix hero grid
19. `/src/components/auth/AuthLayout.jsx` + `/src/components/auth/AuthLayout.css` — Remove editor replica, use shared components
20. `/src/pages/Login.jsx`, `/src/pages/Register.jsx`, `/src/pages/ForgotPassword.jsx` — Use new UI components
21. `/src/pages/Dashboard.jsx` — Use Layout, StatCard, Table components
22. `/src/pages/Problems.jsx` — Use Layout, Table, Search, Filter components
23. `/src/pages/ProblemDetails.jsx` — Fix editor collapse, use shared editor config
24. `/src/components/CodeEditor.jsx` — Make it the single Monaco wrapper
25. `/src/pages/Sandbox.jsx` — Use shared editor, fix pane heights
26. `/src/pages/Leaderboard.jsx` — Use Layout, Table, virtualization
27. `/src/pages/Profile.jsx` — Use Card, Badge components
28. `/src/pages/AdminDashboard.jsx` + Manage* — Use Layout, Table, StatCard
29. `/src/pages/assessment/*` — Fix three-panel layout, use shared components
30. `/src/pages/contest/*` — Same as assessments

---

## ⚠️ Risk Assessment

| Change | Risk Level | Mitigation |
|--------|------------|------------|
| Layout component wrapper | Low | Wraps existing, no logic change |
| Navbar mobile menu | Medium | Test all routes, auth states |
| Sidebar mobile drawer | Medium | Test collapse/expand, overlay |
| Button/Card/Input consolidation | **High** | **Do incrementally per page**; visual regression testing |
| Monaco editor shared config | Low | Extract config object, test each page |
| Floating widget removal | Low | Visual only, no logic |
| CSS import order fix | Low | Test theme switching |
| Three-panel layout fix | Medium | Test splitters, mobile stack |

---

## 📊 Estimated Effort

| Phase | Days | Notes |
|-------|------|-------|
| Priority 1 (Broken UI) | 9-10 | Core usability blockers |
| Priority 2 (Consistency) | 7-8 | Component library creation |
| Priority 3 (UX Polish) | 5 | Loading, empty, transitions |
| Priority 4 (Visual Polish) | 4.5 | Glassmorphism, animations |
| **Total** | **25-28 days** | ~5-6 weeks for 1 engineer |

---

## ✅ Quick Wins (Can Do This Week)

1. **Fix CSS import order** in `main.jsx` — 10 minutes
2. **Add `min-height: 0`** to Monaco editor containers — 30 minutes
3. **Wrap all tables** in `.table-responsive` / `overflow-x: auto` — 2 hours
4. **Remove `transform: scale`** assumptions — verify 100% zoom works — 1 hour
5. **Add mobile hamburger** to Navbar — 2 hours
6. **Convert inline styles** in Dashboard to theme.css variables — 3 hours

---

## 📝 Next Steps

1. **Present this report** to stakeholders
2. **Agree on component library approach** (new `ui/` folder vs extend existing)
3. **Start with Priority 1** — fix broken layouts first
4. **Create shared components** in parallel
5. **Migrate pages one by one** to new components
6. **Visual regression testing** after each page migration

---

*End of Audit Report*