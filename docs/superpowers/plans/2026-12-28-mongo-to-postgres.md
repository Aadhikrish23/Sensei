# MongoDB to Postgres Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Sensei keeps everything in Postgres and runs without MongoDB.

**Architecture:** Three Prisma models replace three Mongo collections, behind one repository file. A copy
script moves existing data. mongoose is removed.

**Tech Stack:** Express 5, Prisma 6, Vitest, `mongodb` driver (copy script only).

**Spec:** `docs/superpowers/specs/2026-12-28-hina-ready-and-sandbox-design.md`, phase 1.

## Global Constraints

- New tables: `InterviewQuestion`, `InterviewAnswer`, `InterviewEvaluation`; deleted with their
  `InterviewSession`; unique on `(sessionId, questionNumber)`.
- `AiMetadata` is not carried over.
- The copy script is a dry run by default, reads MongoDB only, skips rows already copied, reports rows
  whose session no longer exists, and compares counts at the end.
- No MongoDB data is deleted. No live database is touched.
- API responses keep their current fields.

## Review Focus

- AI feedback with a list missing or given as one string: the answer is still saved (Task 2).
- A NUL character in an answer: saved without it, not a 500; Postgres rejects it, MongoDB did not (Task 2).
- Old data with missing optional fields: copied with defaults (Task 3).
- Old data missing a required field: counted as invalid, the rest still copied (Task 3).
- Copy script run twice: the second run adds nothing (Task 3).

---

### Task 1: Tables

**Files:** Modify `Backend/prisma/schema.prisma`; create `Backend/prisma/migrations/20261228000000_interview_logs/migration.sql`.

**Interfaces:** Produces Prisma models `interviewQuestion`, `interviewAnswer`, `interviewEvaluation`, each with
`@@unique([sessionId, questionNumber])`, columns named as the Mongo fields, lists as `String[] @default([])`,
scores `Float`, the four coding scores `Float?`.

- [ ] Add the models and relations; generate the SQL with `prisma migrate diff`; `npx prisma generate`.
- [ ] `npx prisma migrate deploy` against `sensei_test` succeeds. Commit.

### Task 2: Services and tests on Postgres

**Files:** Create `Backend/src/repositories/interviewLog.repo.ts`; modify `interview.service.ts`, `mock.service.ts`,
`transcript.service.ts`, `review.service.ts`, `session-summary/sessionSummary.service.ts`, `account.service.ts`,
`src/index.ts`; delete `src/models/`, `src/repositories/*.mongo.repo.ts`, `src/lib/mongo.ts`; modify `tests/`.

**Interfaces:** Produces
`createQuestion(data)`, `getQuestion(sessionId, questionNumber)`, `getLatestQuestion(sessionId)`,
`getSessionQuestions(sessionId)` (returns `{questionText, skillTags, difficulty}[]`),
`saveAnswer(data)` and `saveEvaluation(data)` (upserts), `textList(value: unknown): string[]`.

- [ ] Move tests to Prisma calls and drop mongoose from them. Add to `tests/phase0.test.ts`:
  "saves an answer holding a NUL character" (answer `"a\u0000b"` gives 200, stored `"ab"`), and
  "saves feedback whose lists are missing or a single string" (`strengths: "Clear"`, no `weaknesses`
  gives 200, stored `["Clear"]` and `[]`).
- [ ] Run `npm test`: fails.
- [ ] Implement the repository; point the services at it, keeping sort order by `questionNumber`; remove the
  Mongo deletes from account deletion (the cascade does it).
- [ ] `npm run build` and `npm test` pass with `LOCAL_URL_Mongo` removed from `tests/env.ts`. Commit.

### Task 3: Copy script

**Files:** Create `Backend/scripts/copyMongoInterviews.ts`, `Backend/tests/copyMongo.test.ts`; add `mongodb`
to devDependencies.

**Interfaces:** Produces
`copyInterviews(read: (collection: string) => Promise<Record<string, unknown>[]>, apply: boolean): Promise<Report[]>`,
`Report = { table: string; found: number; copied: number; existing: number; orphaned: number; invalid: number }`.
Collections: `questionlogs`, `answerlogs`, `evaluationlogs`. CLI: `npx tsx scripts/copyMongoInterviews.ts [--apply]`
reading `LOCAL_URL_Mongo` and `DATABASE_URL`; exits 1 if `found !== copied + existing + orphaned + invalid`.

- [ ] Tests with a fake `read`: dry run writes nothing but reports `copied` as what it would copy; apply copies
  and keeps `createdAt`; second apply reports all `existing`; unknown session is `orphaned`; a question without
  `questionText` is `invalid`; missing lists become `[]`.
- [ ] Run: fails. Implement with `createMany({ skipDuplicates: true })`. Run: passes. Commit.

### Task 4: Remove MongoDB everywhere

**Files:** `Backend/package.json`, `.github/workflows/ci.yml`, `render.yaml`, `README.md`, `docs/DEPLOY.md`.

- [ ] `npm uninstall mongoose @types/mongoose`; drop the CI mongo service and the env entries; document the
  one-time copy in `docs/DEPLOY.md`.
- [ ] `git grep -i mongo` shows only the copy script, its test, its dependency, the deploy note and the specs.
- [ ] `npm run build`, `npm test` pass; the built server starts with no Mongo setting.
- [ ] Rehearse the script on a scratch copy of the local database. Commit.
