# Web Platform for Programming Skill Development and Performance Evaluation

**Springboard Internship Jun 2026** · Product name: **CodeArena**

Full-stack coding practice platform: **Spring Boot 3** backend + **React.js** frontend, multi-language code evaluation (Judge0 sandboxed execution), JWT auth, problem bank, submissions, leaderboard, admin panel — plus an **AI assistant**, a **study-planner calendar**, a **support ticketing center**, and a **verified-creator workflow** for coding assessments.

> Detailed compliance vs project statement: [`docs/PROJECT_COMPLIANCE.md`](docs/PROJECT_COMPLIANCE.md)  \
> Secrets setup: [`docs/SECRETS.md`](docs/SECRETS.md)

## Features

### Practice & gamification
- JWT authentication (register with OTP, login, password reset)
- Problem bank with difficulty, topics, sample/hidden test cases
- **XP scoring** — first accepted solve awards points (Easy 10 / Medium 25 / Hard 50; admin override)
- Monaco Editor (Java, Python, C++, C, JavaScript) with **per-problem starter code**
- Run sample tests + full submit with per-test results
- Rate limit: max 5 submissions per problem per user per minute
- Progress dashboard (XP, level, streak, badges, solved by difficulty, languages, rank, **activity timeline**)
- **Leaderboards** — Global / Weekly / Language · rank by XP, acceptance rate, or runtime
- **Markdown** problem descriptions (headers, lists, tables, code, images)
- **Hints** unlock one-by-one; **editorials** unlock after solve or N failed attempts
- **Gamification** — levels, daily streaks, badges (Hard Master, 100 Solved, 7-Day Streak)

### AI Assistant (Gemini)
- Floating chat widget on every authenticated page, **streaming replies** (Server-Sent Events)
- **Multi-agent routing** — specialist agents for problems, profile, leaderboard, certificates, assessments, calendar, support, and admin analytics
- Intent classification + language detection with **Google Translate** fallback, so answers come back in the user's language
- Conversation history persisted per session; works with a local rule engine when no Gemini key is set
- Assistant also available on the marketing site

### Study-planner Calendar
- Tasks (priority/category), events (one-off or repeating), reminders (snooze / complete), goals (progress tracking), per-day notes
- **ICS + CSV export** and **ICS batch import**; full-text search and "upcoming" digest
- Scheduler-driven email + in-app reminders (notification bell + toast watcher)

### Support Center
- Ticket creation with category, priority, screenshots/browser info
- Reply / close conversation flow per ticket
- **Admin console**: assign agents, internal notes, resolve, notify users
- In-app notification bell with unread counts

### Assessment Arena (verified-creator workflow)
- Host: create assessment, invite emails (unique secret codes), live dashboard, export results
- Guest: join without account, pre-assessment wizard, waiting room, personal timer, anti-cheat arena (tab-switch, blur, copy/paste, DevTools detection)
- **Creator verification**: new assessments go through an admin **review queue** (DRAFT → SUBMITTED_FOR_REVIEW → APPROVED / REJECTED with reason); approved creators become "verified" and publish directly
- Email notifications on approval / rejection; verified-creator badge on the host dashboard

### Profile & i18n
- **Avatar upload** (image only, 5 MB cap) + external avatar URL
- **GitHub-style activity calendar** — per-day solves, XP, submissions, certificates, badges, assessments for any year
- **Multilingual UI — 19 languages** (en, hi, bn, gu, kn, ml, mr, pa, ta, te, de, es, fr, it, ja, ko, pt, ru, zh) via per-namespace i18next bundles + language settings page
- Soft Modern SaaS UI with light/dark mode, framer-motion animations, responsive sidebar/drawer

### Admin
- Manage problems (points, starters, hints, editorial), users, submissions
- **Certifications**: issue/manage certificates, upload assets (logo/signature), analytics dashboard
- **Assessment review queue**, support console, user management

## Tech stack

| Layer | Technology |
|-------|------------|
| Backend | Java 21, Spring Boot 3.5, Spring Security 6, JPA, PostgreSQL |
| Execution | Judge0 CE (free keyless instance, self-hosted via Docker, or RapidAPI) — sandboxed multi-language judge |
| AI | Gemini (free tier, model fallback chain) + local rule-based engine |
| Frontend | React 19, Vite, Monaco Editor, React Router, i18next, framer-motion, Chart.js |
| Infra | Docker Compose (PostgreSQL), Docker Compose Judge0 (self-hosted) |

## Quick start

### 1. Database

```bash
cd docker
docker compose up -d
```

Create DB `programming_platform` if needed.

### 2. Backend secrets (local)

```bash
cp backend/src/main/resources/application-local.properties.example \
   backend/src/main/resources/application-local.properties
# Edit with your DB, JWT, Judge0, and mail credentials
```

```bash
cd backend
./mvnw spring-boot:run
```

API: `http://localhost:8081` (the local profile overrides the default port)

Optional: set `GEMINI_API_KEY` to enable the Gemini-powered AI assistant (falls back to the local engine when unset).

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

App: `http://localhost:5173`

### 4. Single-jar production build

The backend serves the built frontend from `backend/src/main/resources/static/` (SPA fallback via `SpaController`). Refresh it after frontend changes:

```bash
cd frontend && npm run build
cp -r dist/* ../backend/src/main/resources/static/
cd ../backend && ./mvnw package
java -jar target/*.jar
```

## Modules (project statement)

1. User Auth · Problem Bank · Sandboxed execution (Judge0)
2. Submission evaluation · Test cases · Leaderboard
3. Monaco editor · Problem browser · Progress dashboard
4. Integration · Testing · Documentation

## Milestone 2 roadmap (implemented)

| Phase | Feature |
|-------|---------|
| 1 | Scoring & XP (`Problem.points`, `User.totalScore`, `SolvedProblem`) |
| 2 | Global / Weekly / Language leaderboards + rank metrics |
| 3 | Markdown descriptions (`react-markdown` + GFM) |
| 4 | Starter code per language on each problem |
| 5 | Hint system (unlock 1 → 2 → 3) |
| 6 | Editorial (explanation / algorithm / complexity / solution) |
| 7 | Levels, badges, daily streaks |

## Milestone 3 — Assessment Arena (implemented)

Organization coding assessments for hiring, campus drives, and exams:

- Split-screen Login / Register + redesigned landing (Login → `/login`, Get Started → `/register`)
- Host: create assessment, invite emails (unique secret codes), live dashboard, export results
- Guest: join without account, pre-assessment wizard, waiting room, personal timer, anti-cheat arena
- Backend package `com.psdp.backend.assessment` + frontend routes under `/assessments/*`

Details: [`docs/MILESTONE_3.md`](docs/MILESTONE_3.md)

## Milestone 4 — AI, Calendar, Support & verified creators (implemented)

- **AI Assistant** (`com.psdp.backend.ai`) — multi-agent Gemini chat with SSE streaming, intent classification, language detection, conversation history; `frontend/src/components/AiAssistant.jsx`
- **Study-planner Calendar** (`com.psdp.backend.calendar`) — tasks, events, reminders, goals, notes; ICS/CSV export/import; scheduler-driven notifications; `frontend/src/pages/Calendar.jsx`
- **Support Center** (`com.psdp.backend.support`) — tickets, replies, admin console, notification bell; `frontend/src/pages/SupportCenter.jsx`, `AdminSupport.jsx`
- **Assessment creator verification** — admin review queue, approve/reject with reason, verified-creator badge, email notifications (`AdminAssessmentController`)
- **Profile overhaul** — avatar upload (`/api/profile/avatar`), GitHub-style activity calendar, dashboard activity timeline
- **i18n** — 19 languages with per-namespace JSON bundles; `LanguageSettings.jsx`; scripts in `frontend/scripts/` (audit/translate/generate)
- **Judge0 hardening** — JDK DNS resolver (fixes VPN/corporate networks), free keyless `ce.judge0.com` default, self-hosted option (`docker-compose.judge0.yml`), friendly error messages
- **Infra** — file uploads (avatars/certificate assets/support screenshots), CORS `PATCH`, single-jar deployment serving the built frontend

## Known gaps / future work

- Async submission queue
- OpenAPI/Swagger + load tests
- Webcam proctoring, AI plagiarism, PDF certificates (see M3 future list)

See `docs/PROJECT_COMPLIANCE.md` for the full checklist.

## Repository

https://github.com/Springboard-Internship-2026/Web-Platform-for-Programming-Skill-Development-and-Performance-Evaluation-Jun-2026
