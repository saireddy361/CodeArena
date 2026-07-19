# Milestone 2 — CodeArena Roadmap (Implemented)

## Phase 1 — Scoring & XP

| Piece | Detail |
|-------|--------|
| `Problem.points` | XP for first AC; defaults Easy **10** / Medium **25** / Hard **50** |
| `User.totalScore` | Cumulative XP |
| `SolvedProblem` | Unique `(user_id, problem_id)` — blocks duplicate XP |
| Award path | `SubmissionService` → `ScoringService.processSubmissionResult` on ACCEPTED only once |

Admin can override `points` when creating/editing a problem.

## Phase 2 — Leaderboard

`GET /api/leaderboard?type=global|weekly|language&rankBy=xp|acceptance|runtime&language=Java`

- **Global** — all-time XP / stats  
- **Weekly** — solves in last 7 days (`SolvedProblem.solvedAt`)  
- **Language** — first-AC language filter  

## Phase 3 — Markdown

Descriptions render with `react-markdown` + `remark-gfm` (headers, lists, tables, code, images).

## Phase 4 — Starter Code

Per-problem fields: `starterCodeJava`, `Python`, `Cpp`, `C`, `Javascript`.  
Editor loads the selected language’s template on problem open.

## Phase 5 — Hints

`hint1`–`hint3` on problem.  
`POST /api/problems/{id}/hints/unlock` unlocks the next hint (persisted in `UserProblemProgress`).

## Phase 6 — Editorial

Fields: explanation, algorithm, complexity, reference solution.  
Unlock when solved **or** after `editorialFailThreshold` failed submissions (default **3**).

## Phase 7 — Gamification

- **Level** = `floor(sqrt(totalScore / 25)) + 1`  
- **Streaks** — consecutive calendar days with a first-AC  
- **Badges**  
  - `HARD_PROBLEM_MASTER` — 10 Hard solves  
  - `HUNDRED_SOLVED` — 100 unique solves  
  - `SEVEN_DAY_STREAK` — 7-day streak  

## New entities

- `SolvedProblem`
- `UserProblemProgress`
- `UserBadge`

Hibernate `ddl-auto=update` + `Milestone2DataBackfill` fill default points / user XP fields on existing rows.
