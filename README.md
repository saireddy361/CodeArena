# CodeArena — Programming Skill Development Platform

Full-stack coding practice platform: **Spring Boot 3** backend + **React.js** frontend, multi-language code evaluation (Judge0 sandboxed execution), JWT auth, problem bank, submissions, leaderboard, and admin panel.

> Detailed compliance vs project statement: [`docs/PROJECT_COMPLIANCE.md`](docs/PROJECT_COMPLIANCE.md)

## Features

- JWT authentication (register with OTP, login, password reset)
- Problem bank with difficulty, topics, sample/hidden test cases
- Monaco Editor (Java, Python, C++, C, JavaScript)
- Run sample tests + full submit with per-test results
- Rate limit: max 5 submissions / problem / user / minute
- Progress dashboard (solved by difficulty, languages, recent activity, rank)
- Global leaderboard (solved + accuracy)
- Admin: manage problems, users, submissions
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

Create DB `programming_platform` if needed (user/pass from `backend/src/main/resources/application.properties`).

### 2. Backend

```bash
cd backend
./mvnw spring-boot:run
```

API: `http://localhost:8080`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:5173`

## Modules (project statement)

1. User Auth · Problem Bank · Sandboxed execution (Judge0)  
2. Submission evaluation · Test cases · Leaderboard  
3. Monaco editor · Problem browser · Progress dashboard  
4. Integration · Testing · Documentation  

## Known gaps / future work

- Local Docker `ProcessBuilder` engine (spec alternative to Judge0)
- Hints & editorials
- Weekly / language-specific leaderboards
- Async submission queue
- OpenAPI/Swagger + load tests
- Full PPT / architecture diagrams

See `docs/PROJECT_COMPLIANCE.md` for the full checklist.
