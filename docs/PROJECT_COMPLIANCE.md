# CodeArena — Project Statement Compliance Audit

**Project:** Programming Skill Development Platform (CodeArena)  
**Stack:** Spring Boot 3 + React.js + PostgreSQL + Judge0  
**Last audited:** 2026-07-12  

This document maps the official project statement / week-wise modules to the current codebase and records what was implemented vs still open.

---

## Architecture note (execution engine)

| Spec | Implementation |
|------|----------------|
| Local Docker sandbox via `ProcessBuilder` (`openjdk:17`, `python:3.11`, `gcc:latest`), 512 MB / 5 s limits | **Alternative:** remote **Judge0 CE** (sandboxed multi-language judge) via RapidAPI |
| Justification | Judge0 provides isolated execution, multi-language support, time/memory limits, and CE/RE/TLE statuses without hosting language images on every developer machine |

If a local Docker engine is required for evaluation, plan a follow-up module replacing `Judge0Service` with a `DockerSandboxService` implementing the same interface.

---

## Weeks 1–2

| Requirement | Status | Notes |
|-------------|--------|-------|
| PostgreSQL schema: users, problems, test_cases, submissions | **Done** | JPA entities + Hibernate DDL |
| submission_results (per test case) | **Done** | `SubmissionResult` entity + persistence on submit |
| leaderboard_entries table | **Partial** | Live SQL aggregation (no denormalized table) |
| Enums: difficulty, status | **Done** | Includes TLE, RE, MLE, PENDING |
| Flyway migrations | **Partial** | Optional `V1__init.sql` scaffold; app may still use `ddl-auto=update` |
| JWT auth register/login + ADMIN role | **Done** | Spring Security 6 + JWT |
| OTP register / password reset | **Done** | Extra vs statement |
| Submission rate limit (5 / problem / min / user) | **Done** | In-memory limiter in submission flow |
| Docker ProcessBuilder sandbox | **Missing*** | Judge0 alternative (see above) |
| Compile-then-run with CE capture | **Partial** | Judge0 compile_output + status_id mapping |
| JUnit engine tests (timeout, OOM, isolation) | **Partial** | Unit tests for normalize + status mapping |

\*Documented architectural alternative.

---

## Weeks 3–4

| Requirement | Status | Notes |
|-------------|--------|-------|
| Hidden + visible test evaluation | **Done** | |
| Whitespace-normalized output compare | **Done** | Normalized compare (CRLF, trim, collapse spaces) |
| Per-test pass/fail, time, memory | **Done** | Stored in `submission_results`; returned on submit |
| Admin problem CRUD + test cases | **Done** | |
| Topic tags on problems | **Done** | `topics` field (comma-separated) |
| Starter code per language | **Partial** | Frontend templates; DB starter fields optional later |
| Submission lifecycle statuses | **Partial** | Final statuses set after judge; synchronous (no async queue) |
| Leaderboard: solved + accuracy | **Done** | Global list with accuracy |
| Weighted / weekly / language boards | **Missing** | Future scope |
| Hints & editorials | **Missing** | Future scope |

---

## Weeks 5–6

| Requirement | Status | Notes |
|-------------|--------|-------|
| Monaco multi-language editor | **Done** | Java, Python, C++, C, JS |
| Split-pane solve UI + Run/Submit | **Done** | |
| Sample run per-test cards | **Done** | |
| Submit verdict modal (all statuses) | **Done** | |
| Problem browser: search, difficulty, topics, solved | **Done** | |
| Progress dashboard (API stats, recent, languages) | **Done** | Heatmap simplified as weekly activity |

---

## Weeks 7–8

| Requirement | Status | Notes |
|-------------|--------|-------|
| End-to-end core flow works | **Partial** | Auth → problems → run → submit → leaderboard |
| Load testing (JMeter/k6) | **Missing** | |
| Swagger / OpenAPI | **Missing** | Add springdoc when finalizing |
| Docker Compose (full stack) | **Partial** | Postgres only |
| Full documentation + PPT | **Partial** | This compliance doc + README scaffold |
| Responsive UI | **Partial** | Breakpoints present; mobile polish ongoing |

---

## Module mapping

1. **User Auth, Problem Bank, Execution** — Auth JWT/OTP ✅ · Schema ✅ · Judge0 execution ✅ (Docker local ⏳)  
2. **Evaluation, Tests, Leaderboard** — Judge + results ✅ · Admin tests ✅ · Leaderboard basic ✅ · Hints ⏳  
3. **Monaco, Browser, Dashboard** — Monaco ✅ · Browser filters ✅ · Dashboard ✅  
4. **Integration & finalization** — Core integration Partial · Docs Partial · Load tests ⏳  

---

## How to demo (E2E)

1. Start PostgreSQL (`docker compose -f docker/docker-compose.yml up -d` or local Postgres).  
2. Run backend: `cd backend && ./mvnw spring-boot:run`  
3. Run frontend: `cd frontend && npm run dev`  
4. Register → Login → Browse problems → Solve (Run samples) → Submit → Leaderboard → Admin (if ADMIN).  

---

## Recommended remaining work (priority)

1. Local Docker sandbox module (if evaluation requires ProcessBuilder).  
2. Hints + editorial unlock after N failures.  
3. Weekly / language leaderboards + difficulty-weighted score.  
4. springdoc-openapi + JMeter suite.  
5. Async submission queue (`PENDING` → `RUNNING` → final).  
6. GitHub-style contribution heatmap (365 days).  
7. Project PPT + architecture diagrams.  
