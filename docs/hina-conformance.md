# Sensei as a Hina module

Module folder: `Backend/`. Run on 2026-12-28 from `E:\Hina`:

```powershell
pwsh scripts/dev-db.ps1 start
corepack pnpm --filter @hina/conformance check E:\Sensei\Backend
```

Result: **21 passed, 0 failed, 11 skipped** (manual, or later Hina sprints).

| Passed | Skipped |
|---|---|
| C1-C5, C7, C11-C14, C16-C21, C24-C28 | C6, C8, C9, C10, C15, C22, C23, C29-C32 |

Rerun 2026-12-30 on Hina `4dc3287`, with a database: 21 passed, 0 failed, 11 skipped.

## Manual checks

- **C9**: the module router adds no CORS, helmet or body parser, and uses Hina's pool. It keeps its
  per-person AI limits, and its own multipart parser on resume upload.
- **C22**: read tools return only the person's own course and activity data.
- **C23**: both writes are `confirm` and undoable; nothing sends, pays or deletes beyond its own undo.
- **C15**: the workspace backfill was rehearsed on a copy of a real local database: 12 users, 3553 child
  rows, none in the wrong workspace.
- **C8**: module code takes settings from `ctx.config`. The rate limiter, error text and the standalone
  database fallback still read `process.env`.

## Not done

- **Screens** (C31, C32): every page except the code editors, built with `npm run build:hina` in `Frontend/`.
  The kit does not check them yet. Rerun 2026-12-29 with screens declared: 21 passed, 0 failed, 11 skipped.
- **Standalone does not boot through `createModule`** (C29): it still starts from `app.ts` with the same
  routes and services.
- **Packaging**: `server.entry` is TypeScript; there is no built, self-contained package.
- **Import** copies database rows only, not uploaded resume files.

## Questions for Hina

1. The host accepts 1 MB of JSON; curriculum import accepts 3 MB standalone. Can a route ask for more? (Solved in Sensei: the file has its own content type.)
2. `importData` cannot reach the module's file store. How should uploaded files move?
3. Sensei keeps its own Python AI service and reaches it by `AI_SERVICES_URL`. When it is off, AI features
   answer with an error. Is that acceptable until the AI moves into the shared service?
4. The code runner loads Python from a CDN. Will the shell's page rules allow it?
5. Unique keys are per user, not per workspace. That is the same thing while a person has one workspace.
