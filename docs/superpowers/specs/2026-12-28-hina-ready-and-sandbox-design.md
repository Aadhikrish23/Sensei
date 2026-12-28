# Sensei: one database, Hina module, and code runs on Yosai

2026-12-28. Status: waiting for the owner's approval.

## Why

1. Complexity answers are read off the code by AI. Running the code on growing inputs adds evidence.
2. Sensei should be able to plug into Hina, which only offers Postgres.

## Not doing

- Mounting Sensei into Hina, or editing `E:\Hina` (Hina sprint 12 does the mount).
- Moving Sensei's Python AI into Hina's shared AI service.
- Deleting any MongoDB data.
- Claiming that a measurement proves a bound.

## Ground rules

- Standalone Sensei keeps working after every phase, with its own login.
- Each phase is its own branch and pull request, reviewed and tested before the next starts.
- Nothing runs against live data or on Yosai without the owner's go-ahead at that step.

## Phase 1: MongoDB to Postgres

- Three new tables: `InterviewQuestion`, `InterviewAnswer`, `InterviewEvaluation`. Each belongs to an
  `InterviewSession` (deleted with it) and is unique on `(sessionId, questionNumber)`.
- `AiMetadata` is dropped: nothing writes it.
- A copy script moves existing data. Dry run by default, reads MongoDB only, skips rows already copied,
  reports rows whose session no longer exists, and compares counts at the end.
- Rollout: deploy (tables are created), then run the script. Old interviews show without their questions
  and answers in between.
- Then remove mongoose, `LOCAL_URL_Mongo`, and the MongoDB service in CI and `render.yaml`.
- Done when: all backend tests pass with no MongoDB running, and the script has been rehearsed on a copy.

## Phase 2: ready for Hina

The module folder is `Backend/`.

### 2a. Server side

- **Prisma 6 to 7.** Hina isolates workspaces through its own connection pool, which Prisma must use.
- **`workspace_id`** on every user-owned table, with an index, per-workspace unique keys, and a backfill
  that gives each existing user one personal workspace. One place in the code stamps it on new rows.
- `AiUsage` is listed as shared, because it also holds the all-users daily total.
- `User` stays as Sensei's profile row. In Hina it is created on first use, so email and password become
  optional in the database; standalone sign-up still requires them.
- `hina.module.json`, `createModule(ctx)`, `standalone.ts`, `hina.conformance.json`.
- All settings come from `ctx.config`; identity only from `ctx.auth`.
- Files go through one interface: `ctx.files` in Hina, disk or R2 standalone.
- AI stays in Sensei's own service, reached through one interface with a configured address.
- Standalone only: sign-up and login, speech routes, `/uploads`.
- Tools (first set): read `sensei.list_courses`, `sensei.recent_activity`, `sensei.suggest_next`;
  write `sensei.start_lesson` (confirm, undoable), which covers "a lesson or quiz starts from Hina".
- Import: `importData` copies one existing account into Hina (one transaction, source read-only,
  dry run, refuses a second run).
- Done when: the conformance kit passes its automated checks and standalone tests pass.

### 2b. Screens

- A plugin build exporting `nav`, `routes`, `createApiClient`, reusing the existing pages.
- Links built from `basePath`, API calls through the given client, no global CSS reset, no own React.
- Done when: the screens open under a non-root base path and the standalone site is unchanged.

This is the largest and least certain part: the pages assume they own the whole site.

### Questions for Hina (recorded in `docs/hina-conformance.md`)

- The host accepts 1 MB of JSON; curriculum import takes 3 MB. In Hina it stays at 1 MB until answered.
- Resume upload is multipart and needs its own parser.
- Whether the shell's page rules allow the code runner and its Python download from a CDN.

## Phase 3: code runs on Yosai

Flow: browser asks for a measurement, the backend stores a job, the Yosai worker asks for the next job,
runs it, posts the result, the browser shows it beside the AI answer. Yosai opens no port.

- Backend: a `RunJob` table; user routes to create and read a job; worker routes to claim and finish one,
  protected by a `RUNNER_SECRET`. Standalone only.
- Worker: a small Node service in `Runner/`. It runs one job at a time.
- Each job runs in a throwaway container: no network, read-only, non-root, no extra capabilities,
  limited CPU, memory, processes and time.
- Python and JavaScript. Each problem needs an input generator; a problem without one shows no measurement.
- Result: time and memory per input size, and one of "consistent with O(...)", "disagrees" or
  "inconclusive". O(n) and O(n log n) usually cannot be told apart.
- Worker not seen recently: say measurement is unavailable at once, and show the AI answer only.
- Only accounts listed in `RUNNER_ALLOWED_EMAILS` may run code on Yosai (proposed, see below).

Risks: a container is not a full security boundary, and the worker's access to Docker is as powerful as
root. Yosai has no backups. gVisor would tighten this and needs `sudo` to install. A polling worker also
keeps a free Render service from sleeping.

## Approaches considered

| Way to reach Yosai | Trade-off |
|---|---|
| **Yosai pulls jobs** (chosen by the owner) | No open port; a few seconds' delay |
| Public tunnel | Faster; a code-running endpoint on the internet |
| Sensei on Yosai, Tailscale only | Safest; only the owner's devices |

Order: database first, because the Hina work changes the same tables; sandbox last, so its new table is
born with `workspace_id`.

## Open for the owner

- Who may run code on Yosai: a list of accounts (proposed) or every signed-in user.
- Whether there is real MongoDB data to move, and where it is.
