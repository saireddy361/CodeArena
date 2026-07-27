# CodeArena Milestone 3 — Contest & Assessment Platform

## Vision

Transform CodeArena into a secure online coding assessment platform for companies, colleges, organizations, and individual users.

Architecture separation:

| Module | Purpose |
|--------|---------|
| **Practice** | Problems, XP, public leaderboards |
| **Assessment Arena** | Invitation-only hiring tests, exams, hackathons |
| **Admin** | Users, problems, submissions |
| **Contest Rooms** | Lightweight timed rooms (existing) |

## Delivered in this milestone

### Module 1 — Landing & authentication

- Modern landing nav: Features · Organizations · Contests · Leaderboard · About · **Login** · **Get Started**
- Login / Register are **full pages** with **split-screen** layout (marketing left, form right)
- Guest CTA: **Join assessment** (no account required)

### Module 2–3 — Assessment creator & invitations

- Host creates assessments with org branding, window + personal duration (30/45/60/90/120), access type, anti-cheat, winner count
- **Searchable multi-select** for languages (not comma-separated text)
- Invite participant emails → **unique secret code per email** + optional invite email (join link, codes, instructions)

### Module 4–5 — Guest flow & pre-assessment wizard

- Flow: Email → Join → Guest registration → Verification → System/Internet checks → Instructions → Rules → Ready → Waiting room
- Email + secret code validated against invitations
- Session restore after refresh

### Module 6–8 — Arena, host dashboard, anti-cheat

- Assessment interface: problem navigator, Markdown statement, Monaco editor, timer, language selector, console, submit, network + violation indicators
- Host dashboard: counts, invites, participants, problems, end assessment, export CSV, winners
- Anti-cheat: tab switch, blur, fullscreen exit, copy/paste, right-click, DevTools shortcuts; warning at 1/2; auto-submit at 2/2

### Module 9–12 — Evaluation, results, branding, sessions

- Reuses Judge0 / existing judge pipeline for submissions
- Ranking + medals (🥇🥈🥉) by score → acceptance → runtime
- Org branding line: *Powered by CodeArena · In association with …*
- Guest session via `X-Assessment-Session` header; single active token rotation; audit logs on backend

## Key routes

| Path | Audience |
|------|----------|
| `/` | Public landing |
| `/login`, `/register` | Split-screen auth |
| `/assessments` | Host list (auth) |
| `/assessments/create` | Create assessment |
| `/assessments/:id/host` | Host monitor dashboard |
| `/assessments/join` / `/assessments/join/:code` | Guest wizard |
| `/assessments/waiting` | Waiting room |
| `/assessments/arena` | Live assessment |
| `/assessments/results` | Guest results |

## Backend APIs (already under `com.psdp.backend.assessment`)

- `GET/POST /api/assessments/**` — host CRUD, invite, dashboard, leaderboard, winners
- `GET/POST /api/guest/assessments/**` — public code lookup, register, session, submit, violations
- Security: guest routes permitted without JWT

## Future (documented, not required for M3)

Live announcements, chat, webcam proctoring, screen recording, AI plagiarism, PDF certificates, CSV bulk import, calendar, HR analytics.
