# Sensei in Hina: design

2026-12-29. Status: waiting for approval.

## Why

Sensei should open inside Hina the way Akiba, Bunko and Yume do, and still run on its own. When Hina is
installed there is **one copy of the data**, held by Hina. The other apps' AI services will later move to
Python the same way Sensei's does.

## Where things stand

Done (branch `feat/hina-module`, PR #36): the server mounts in Hina with five tools and a one-account
import. Hina's conformance kit: 21 passed, 0 failed, 11 skipped.

Missing: screens, AI inside Hina, a package, and the launcher that picks Hina or standalone.

## Goals

1. Sensei opens at `/app/sensei` in Hina with its courses, coding practice, mock interviews, reviews,
   resumes and reports.
2. Sensei's AI runs inside Hina's Python service.
3. Standalone Sensei (DevDeck) keeps working on a PC without Hina.
4. With Hina installed and the data imported, starting Sensei opens it in Hina. No second server.

## Not in this design

- Spoken questions with Sensei's own Kokoro voice. In Hina the browser's voice is used.
- The desktop and Android apps.
- Running code on the Yosai server.
- Render. The live deployment is parked; merging to `main` still deploys it unless auto-deploy is off.

## Approaches to the AI

| | What it is | Trade-off |
|---|---|---|
| **A. Inside Hina's Python service (chosen)** | Hina's brain loads each module's AI routes under `/ai/<id>/` | One Python process, and the next apps reuse it. Needs more work in Hina |
| B. Own process started by Hina | Sensei's AI service ships in its package | Less Hina work; one more process per app |
| C. Rewrite in Node | AI calls move into the module | No Python, but throws away working code and goes against the plan to use Python |

Chosen A: it is what Hina's module contract describes (`ctx.ai`, "modules keep their own prompts and
routers there").

## Design

### 1. Screens

- `Frontend/` gains a second build that makes `web/dist/plugin.js` and `plugin.css`, exporting what Hina's
  shell expects (`nav`, `routes`, `createApiClient`). The pages are shared with standalone, not copied.
- Hina signs the person in, so the plugin has no sign-in, sign-up or password pages. Account pages that
  change a Sensei password are hidden.
- Links are built from `basePath`; requests go through the `fetch` Hina passes in.
- Styles apply only inside Sensei's own wrapper, so they cannot change Hina's look.

### 2. Code editor and code runner

Hina's page rules allow scripts only from itself. Today the editor and the Python runner load from a public
CDN, so both would be blocked.

- The editor and Python files ship inside Sensei's package.
- Learner code runs in a separate sandboxed page with its own, looser rules. Hina's own rules stay as
  they are, and that page cannot reach the person's sign-in.

### 3. AI

- Sensei's Python routes ship in the package under `ai/`. Hina's brain loads them at `/ai/sensei/...`.
- The module sends AI calls through `ctx.ai`; standalone keeps calling its own service. The routes are the
  same code.
- AI keeps using OpenAI with your key, set once as a Sensei setting in Hina. It is never put in the package.
- Only Hina's host may call `/ai/...`, proven with a key made at each start. Without this any program on
  the PC could spend your OpenAI credit.
- If the Python service is not running, AI features say so and everything else works.

### 4. Changes in Hina

On a new branch in its own worktree, so current Hina work is not touched.

1. The brain loads module AI routes and checks the host's key.
2. The installed runtime starts the brain for this and tells the host its address.
3. The installer's Python gains Sensei's libraries.
4. A sandboxed page for running code (section 2).
5. A larger request limit for the routes that need it (course import accepts 3 MB; Hina allows 1 MB).

### 5. Package and import

- `Backend/pack.mjs` builds one self-contained `.hinapkg`: built server code, production libraries,
  migrations, screens, AI routes.
- PDF reports use the Microsoft Edge already on the PC, so the package carries no browser. Standalone is
  unchanged. *(My call.)*
- Import runs once with `hina module import sensei`: dry run first, then your yes. It also copies uploaded
  resume files, which today are left behind.

### 6. One copy

Sensei gets one launcher, which becomes its single DevDeck entry:

- Hina installed, Sensei module present and data imported: start nothing and open Sensei in Hina.
- Otherwise: start backend, AI service and frontend as today.
- Hina installed but not answering: start standalone and say clearly that this is the old local copy.
  Changes made then are **not** carried into Hina. This is Hina's rule for every product.

The old local database stays on disk until you delete it. Because Hina's own page handles sign-in,
"Sign in with Hina" is not needed in standalone Sensei for this.

## Constraints

- Standalone behaviour does not change, and its tests keep passing.
- Module code never asks whether it is inside Hina.
- No real data is imported without your yes, and only after a backup and a dry run.
- Hina's current protections are not loosened for its own pages.

## Order of work

Each step ends in something you can try.

1. Screens in a development Hina (without AI and code running).
2. Code editor and runner.
3. AI inside Hina.
4. Package, install and import your data.
5. The launcher.

## Done when

Sensei installs into your Hina, shows your imported courses and reports, an AI mock interview and a Python
exercise both work, and pressing Start in DevDeck opens it in Hina. With Hina uninstalled, the same button
starts standalone Sensei.

## Left to the builder

How styles are scoped, how the two frontend builds share code, how the brain finds module routes, and how
the sandboxed page talks to the screens.
