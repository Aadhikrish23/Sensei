# Hina Module (server side) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `Backend/` passes Hina's conformance kit as module `sensei` and still runs standalone.

**Architecture:** Services keep their singletons (`prisma`, AI client, files, settings), but each is filled
once at start: by `createModule(ctx)` in Hina, by the standalone entry otherwise. `workspace_id` is filled by
a column default read from `app.workspace_id`, which Hina's pool sets per request and the standalone pool sets
the same way, so no create call changes.

**Tech Stack:** Prisma 7 with `@prisma/adapter-pg`, Express 5, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-28-hina-ready-and-sandbox-design.md`, phase 2a. Hina's side:
`E:\Hina\docs\module-contract.md`, `E:\Hina\packages\contract\src\index.ts` (read-only; never edit `E:\Hina`).

## Global Constraints

- Module id and schema `sensei`; `engines.hina` `>=0.1.0 <1.0.0`; contract `"1"`; `requires` from `ai`, `files`, `jobs`.
- Every table holding user data has `workspace_id uuid not null` and an index starting with it. Shared: `AiUsage`.
- Standalone keeps its own login, routes and responses; all existing tests keep passing.
- Module code reads no `process.env`; identity comes only from `ctx.auth`; no global middleware in the module router.
- No migration runs against a live database.

## Review Focus

- A request in workspace A naming workspace B's course, session or attempt id: not found, nothing changed (Task 5).
- A first request from a Hina user with no Sensei row, twice at once: one row, both served (Task 3).
- Existing rows after the backfill carry their owner's workspace, children included (Task 2).
- Import run twice, or into a non-empty workspace: refused, nothing written (Task 4).
- A setting absent in Hina (AI address, limits): the module starts and says so, rather than crashing (Task 3).

---

### Task 1: Prisma 7

**Files:** `prisma/schema.prisma`, create `prisma.config.ts`, `src/lib/prisma.ts`, every `@prisma/client` import,
`tests/globalSetup.ts`, `package.json`, `.gitignore`, `tsconfig.json`.

**Interfaces:** Produces `src/generated/prisma` (generator `prisma-client`), and in `src/lib/prisma.ts` a default
export with today's `PrismaClient` surface plus `setPrisma(client: PrismaClient): void`.

- [ ] Upgrade `prisma`, `@prisma/client`, add `@prisma/adapter-pg`, `pg`; move the URL to `prisma.config.ts`.
- [ ] `npm run build` and `npm test` pass unchanged. Commit.

### Task 2: workspace_id

**Files:** `prisma/schema.prisma`, one migration, create `src/lib/workspace.ts`, auth middleware, `tests/workspace.test.ts`.

**Interfaces:** Produces `runInWorkspace<T>(workspaceId: string, fn: () => T): T`, `currentWorkspace(): string | undefined`,
and a standalone pool class that sets `app.workspace_id` on each checkout. `User.workspaceId` is the personal
workspace (default random); every other user table defaults to the setting, or the nil uuid when unset.

- [ ] Test: two signed-in users each create a course; each row, and its modules and items, carries its owner's
  `User.workspaceId`. Fails.
- [ ] Migration adds the columns, backfills from the owner through each parent, sets not null, adds indexes.
- [ ] Test passes, whole suite passes. Commit.

### Task 3: createModule

**Files:** create `hina.module.json`, `src/hina.ts`, `src/hina/contract.ts` (types copied from Hina),
`src/hina/router.ts`, `src/hina/tools.ts`, `src/lib/identity.ts`, `src/lib/settings.ts`, `tests/hina.test.ts`;
modify `aiClient.ts`, `storage.services.ts`, every `process.env` reader reachable from the router, `app.ts`.

**Interfaces:** Produces `createModule(ctx: ModuleContext): HinaModule`; `setIdentity(fn)`, `setSettings(values)`,
`setAiTransport(fn)`, `setFiles(files)`. Tools: `sensei.list_courses`, `sensei.recent_activity`,
`sensei.suggest_next` (read, auto), `sensei.start_lesson` (write, confirm, undoable).

- [ ] Tests with a fake `ctx` over the test database: each tool, propose writes nothing, undo restores, first
  request creates one profile row, health reports a dead database.
- [ ] Implement; `npm test` passes. Commit.

### Task 4: Import

**Files:** create `src/hina/import.ts`, `tests/hinaImport.test.ts`.

**Interfaces:** Produces `importData(a)` as in `E:\Hina\docs\module-guides\launch-integration.md`.

- [ ] Tests between two test schemas: dry run writes nothing; one account copied with counts; source unchanged;
  second run refused. Implement, pass. Commit.

### Task 5: Conformance

**Files:** create `hina.conformance.json`, `docs/hina-conformance.md`.

- [ ] Run `corepack pnpm --filter @hina/conformance check E:\Sensei\Backend` from `E:\Hina` against its scratch
  database until no automatic check fails. Record output, manual items and questions for Hina. Commit.
