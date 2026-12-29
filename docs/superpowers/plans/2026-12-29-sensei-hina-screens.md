# Sensei screens in Hina: implementation plan (step 1 of 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sensei opens at `/app/sensei` in a development Hina, with every page except the code editors.

**Architecture:** A second Vite build in `Frontend/` produces one classic script and stylesheet in
`Backend/web/dist/`. It reuses the standalone pages and swaps three things: the router (links get the
base path), the HTTP transport (Hina's `fetch`) and the outer layout.

**Tech Stack:** React 19, React Router 7, Vite 7 (lib build, IIFE), Tailwind 3, axios, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-sensei-in-hina-design.md`

## Global Constraints

- Standalone behaviour does not change: `npm run dev` and `npm run build` in `Frontend/` work as before.
- `react`, `react-dom`, `react/jsx-runtime`, `react-router-dom` are external: `HinaShared.React`,
  `HinaShared.ReactDOM`, `HinaShared.ReactJSXRuntime`, `HinaShared.ReactRouterDOM`.
- From the shared router use only: `Routes, Route, Link, NavLink, Navigate, Outlet, useNavigate,
  useLocation, useParams, useSearchParams`.
- The script registers `window.__hinaPlugins.sensei = { nav, routes, createApiClient }`.
- Styles apply only under `#sensei-root`. No `html`, `body` or `:root` rule in `plugin.css`.
- Nothing in `E:\Hina` is edited in this step. No real data is used.
- Never run `npx tsc -b` in `Frontend/`.

## Review Focus

- Reloading a deep address (`/app/sensei/courses/<id>`) shows that course.
- A request still refused after Hina's own retry shows a message; it never goes to Sensei's sign-in.
- A second person signing into Hina in the same browser does not see the first one's saved drafts.
- A link to a coding problem or React task shows "not in Hina yet", not a blank page.
- Leaving Sensei leaves Hina's Home looking as before.

---

### Task 1: Links and requests that work under Hina

**Files:**
- Create: `Frontend/src/hina/paths.ts`, `Frontend/src/hina/router.tsx`, `Frontend/src/hina/adapter.ts`
- Modify: `Frontend/src/api/axios.ts`, `Frontend/package.json`
- Test: `Frontend/src/hina/hina.test.ts`

**Interfaces (produces):**
- `paths.ts`: `setBase(base: string): void`; `under(to: To): To` prefixes absolute paths (string or
  `{pathname}`), leaving relative ones, numbers and already-prefixed ones; `strip(pathname: string): string`.
- `router.tsx`: re-exports the names in Global Constraints from `window.HinaShared.ReactRouterDOM`,
  with `Link`, `NavLink`, `Navigate`, `useNavigate` applying `under`, and `useLocation` applying `strip`.
- `adapter.ts`: `hinaAdapter(fetcher: (path: string, init?: RequestInit) => Promise<Response>): AxiosAdapter`.
- `axios.ts`: `useHost(baseUrl: string, adapter: AxiosAdapter): void` sets both on `apiClient` and turns
  off the 401 refresh path.

- [ ] **Step 1: Add Vitest** (`npm i -D vitest`, script `"test": "vitest run"`) and write the failing tests:

```ts
setBase("/app/sensei");
expect(under("/courses/1?a=1")).toBe("/app/sensei/courses/1?a=1");
expect(under("/")).toBe("/app/sensei");
expect(under("edit")).toBe("edit");
expect(under("/app/sensei/courses")).toBe("/app/sensei/courses");
expect(under({ pathname: "/mocks", search: "?x=1" })).toEqual({ pathname: "/app/sensei/mocks", search: "?x=1" });
expect(strip("/app/sensei")).toBe("/");
expect(strip("/app/sensei/reviews")).toBe("/reviews");

// adapter, with a fake fetcher recording its calls
await client.get("/courses", { params: { limit: 2 } });   // calls "/m/sensei/courses?limit=2"
await client.post("/courses", { a: 1 });                  // body '{"a":1}', content-type application/json
await client.post("/resumes/upload", formData);           // body is the FormData, no content-type header
await expect(client.get("/nope")).rejects.toMatchObject({ response: { status: 404, data: { detail: "No route" } } });
expect((await client.get("/pdf", { responseType: "blob" })).data).toBeInstanceOf(Blob);
```

- [ ] **Step 2:** `npm test` fails (modules missing).
- [ ] **Step 3:** Write the three files. The adapter builds the URL with `axios.getUri`, combines
  `config.signal` with `AbortSignal.timeout(config.timeout)`, and throws `AxiosError` for non-2xx with
  the parsed body. In `axios.ts`, `showError` also reads `body.detail` after `body.message`.
- [ ] **Step 4:** `npm test` passes; `npm run build` passes.
- [ ] **Step 5:** Commit `Links and requests that work under Hina`.

### Task 2: The plugin build

**Files:**
- Create: `Frontend/src/appRoutes.tsx`, `Frontend/src/hina/plugin.tsx`, `Frontend/src/hina/HinaLayout.tsx`,
  `Frontend/src/hina/scopeCss.ts`, `Frontend/vite.hina.config.ts`
- Modify: `Frontend/src/App.tsx`, `Frontend/package.json` (`"build:hina": "vite build --config vite.hina.config.ts"`), `.gitignore` (`Backend/web/`)
- Test: `Frontend/src/hina/hina.test.ts`

**Interfaces:**
- Consumes: Task 1.
- `appRoutes.tsx`: exports `sharedRoutes`, a fragment with the `<Route>`s for dashboard, interview,
  courses, mocks (interview, coding list, reports), attempts, backlog, reviews, resumes, jobs and the
  old-address redirects, moved unchanged out of `App.tsx`. Account, sign-in and the two editor pages stay
  in `App.tsx`.
- `scopeCss.ts`: `scope(selector: string, root = "#sensei-root"): string`.
- `plugin.tsx`: `createApiClient(baseUrl, fetcher)` calls `useHost` and returns `{ baseUrl, fetch: fetcher }`;
  `routes = [{ path: "/", Component: Sensei }, { path: "*", Component: Sensei }]`;
  `nav = [Dashboard /dashboard, Courses /courses, Mock interviews /mocks, Reviews /reviews, Backlog /backlog, Profile /profile]`.

- [ ] **Step 1: Failing tests**

```ts
expect(scope("html")).toBe("#sensei-root");
expect(scope(":root")).toBe("#sensei-root");
expect(scope("body")).toBe("#sensei-root");
expect(scope(".flex")).toBe("#sensei-root .flex");
expect(scope("*")).toBe("#sensei-root *");
expect(scope("::selection")).toBe("#sensei-root ::selection");
```

- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3:** Move the shared routes; `npm run build` still passes.
- [ ] **Step 4:** Write the plugin. `Sensei({ basePath })` calls `setBase(basePath)` before rendering,
  asks `GET /me` and calls `setOwner(userId)` before showing any page (skeleton until then), renders
  `<div id="sensei-root">` with `AppToaster` and nested `<Routes>`. `index "/"` redirects to `/dashboard`;
  `coding/:problemId` and `frontend/:taskId` render "Writing code is not in Hina yet. Use Sensei on its
  own for now."; `profile` shows Resume and Job descriptions only. `HinaLayout` is a tab bar made from
  `nav` (Hina's shell has no sub-menu) above `<Outlet />`.
- [ ] **Step 5:** `vite.hina.config.ts`: entry `src/hina/plugin.tsx` (it registers the global itself),
  `outDir ../Backend/web/dist`, format `iife`, files `plugin.js`/`plugin.css`, externals from Global
  Constraints, alias `react-router-dom` to `src/hina/router.tsx`, `define process.env.NODE_ENV`, and
  inline PostCSS: tailwindcss, autoprefixer, then a plugin applying `scope` to every rule not inside
  `@keyframes`.
- [ ] **Step 6:** `npm test && npm run build && npm run build:hina` pass. Check the output:
  `grep -cE '(^|\})\s*(html|body|:root)\b' ../Backend/web/dist/plugin.css` prints `0`.
- [ ] **Step 7:** Commit `Build Sensei's screens for Hina`.

### Task 3: The module says it has screens

**Files:**
- Modify: `Backend/hina.module.json`, `Backend/src/hina/router.ts`, `docs/hina-conformance.md`
- Test: `Backend/tests/hina.test.ts`

**Interfaces (produces):** `GET /m/sensei/me` -> `{ userId: string }` (module router only; signed in).
Manifest `web: { entry: "web/dist/plugin.js", basePath: "/app/sensei", layout: "full", nav: <Task 2's nav> }`.

- [ ] **Step 1:** Failing test: through `module.router`, `GET /me` answers `{ userId: caller.userId }`.
- [ ] **Step 2:** `npm test` fails with 404.
- [ ] **Step 3:** Add the route (behind `authenticate`) and the manifest entry.
- [ ] **Step 4:** `npm test` passes; after `npm run build:hina`, the conformance kit shows 0 failed.
- [ ] **Step 5:** Record the run in `docs/hina-conformance.md`; commit `Sensei declares its screens`.

### Task 4: Try it in a development Hina

**Files:** Create: `scripts/dev-hina.ps1`

- [ ] **Step 1:** Script: build the plugin, make `%TEMP%\sensei-hina-modules\sensei` a junction to
  `Backend`, start Hina's scratch Postgres (`E:\Hina\scripts\dev-db.ps1 start`), set
  `HINA_DATABASE_URL` to it, `HINA_SECRET` to a fixed dev-only value and `HINA_MODULES_DIR`, then run
  Hina's host and shell (`corepack pnpm --filter @hina/host dev`, `... @hina/shell dev`).
- [ ] **Step 2:** In the browser at `http://localhost:5180`, create a test account and open
  `/app/sensei`. Pass: each nav page loads; a ready-made course starts and a lesson opens; reload on a
  course address works; a coding problem shows the notice; a second account sees none of the first
  one's work; Hina's Home looks as before after leaving. No console errors from Sensei.
- [ ] **Step 3:** Fix what fails, with a test where the logic allows one; screenshot the dashboard.
- [ ] **Step 4:** Commit `Run Sensei in a development Hina`.

## Later plans

2 code editor and runner, 3 AI inside Hina, 4 package and import, 5 the launcher.
