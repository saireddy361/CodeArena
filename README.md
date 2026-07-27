# Web Platform for Programming Skill Development and Performance Evaluation

**Springboard Internship Jun 2026** · Product name: **CodeArena**

Full-stack coding practice platform: **Spring Boot 3** backend + **React.js** frontend, multi-language code evaluation (Judge0 sandboxed execution), JWT auth, problem bank, submissions, leaderboard, and admin panel.

> Detailed compliance vs project statement: [`docs/PROJECT_COMPLIANCE.md`](docs/PROJECT_COMPLIANCE.md)  
> Secrets setup: [`docs/SECRETS.md`](docs/SECRETS.md)

## Features

- JWT authentication (register with OTP, login, password reset)
- Problem bank with difficulty, topics, sample/hidden test cases
- **XP scoring** — first accepted solve awards points (Easy 10 / Medium 25 / Hard 50; admin override)
- Monaco Editor (Java, Python, C++, C, JavaScript) with **per-problem starter code**
- Run sample tests + full submit with per-test results
- Rate limit: max 5 submissions per problem per user per minute
- Progress dashboard (XP, level, streak, badges, solved by difficulty, languages, rank)
- **Leaderboards** — Global / Weekly / Language · rank by XP, acceptance rate, or runtime
- **Markdown** problem descriptions (headers, lists, tables, code, images)
- **Hints** unlock one-by-one; **editorials** unlock after solve or N failed attempts
- **Gamification** — levels, daily streaks, badges (Hard Master, 100 Solved, 7-Day Streak)
- Admin: manage problems (points, starters, hints, editorial), users, submissions
- Soft Modern SaaS UI with light/dark mode

## Tech stack

| Layer | Technology |
|-------|------------|
| Backend | Java 21, Spring Boot 3.5, Spring Security 6, JPA, PostgreSQL |
| Execution | Judge0 CE (RapidAPI) — sandboxed multi-language judge |
| Frontend | React 19, Vite, Monaco Editor, React Router |
| Infra | Docker Compose (PostgreSQL) |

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

API: `http://localhost:8080`

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

App: `http://localhost:5173`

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

## Known gaps / future work

- Local Docker ProcessBuilder engine (spec alternative to Judge0)
- Async submission queue
- OpenAPI/Swagger + load tests
- Webcam proctoring, AI plagiarism, PDF certificates (see M3 future list)

See `docs/PROJECT_COMPLIANCE.md` for the full checklist.

## Repository

https://github.com/Springboard-Internship-2026/Web-Platform-for-Programming-Skill-Development-and-Performance-Evaluation-Jun-2026
