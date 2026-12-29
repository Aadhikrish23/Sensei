# Sensei on the Hina server: handover

For the Hina session. 2026-12-29. Branch `feat/runner-package` (stacked on PRs #36, #37, #38; none merged).

## What Hina needs

1. **Hina with commit `31ef999`** (`web.sandbox`, on `feat/ring-motion`) before installing Sensei. An older Hina
   refuses the manifest, because its `web` schema allows no unknown keys. The current `E:\Hina` checkout
   (`feat/kokoro`) is one such.
2. **One change to the sandbox policy: add `allow-forms`** to the header's `sandbox` directive
   (`SANDBOX_HEADERS` in `apps/host/src/host.ts`), giving `sandbox allow-scripts allow-forms; …`.
   Without it, `onSubmit` never fires in React previews, so a to-do task looks broken to the learner.
   `form-action 'none'` still stops any real submission. Sensei's iframe already asks for `allow-forms`.
3. The rest of the policy as built (`img-src data: blob:`, `font-src 'self' data:`) is what Sensei needs.

## Package

`sensei-1.0.0.hinapkg`, built on Linux x64 with Node 24. About 185 MB zipped, 710 MB unpacked.
Build (from the repository root, needs `bsdtar`, Debian `libarchive-tools`):

```bash
node Backend/pack.mjs <output folder>
```

Install, with Hina stopped:

```bash
hina module install sensei-1.0.0.hinapkg
```

```bash
hina module config sensei AI_SERVICES_URL=http://127.0.0.1:8101 REPORT_BROWSER_PATH=/usr/bin/chromium
```

```bash
hina module config sensei AI_SERVICE_SECRET=<the same value as in the AI service's env file>
```

The secret on a command line lands in shell history; use Hina's hidden prompt for secrets if your build has it.

Settings (module `sensei`):

| Key | Needed | Value |
| --- | --- | --- |
| `AI_SERVICES_URL` | yes, for AI | `http://127.0.0.1:8101` (without it Sensei tries `localhost:8000`) |
| `AI_SERVICE_SECRET` | yes, for AI | secret, shared with the AI service |
| `REPORT_BROWSER_PATH` | yes, for PDF reports | `/usr/bin/chromium` |
| `AI_DAILY_LIMIT`, `AI_DAILY_TOTAL_LIMIT` | no | AI requests a day, per person and in all |

On the server: Node 24 (whatever Hina runs on) and `apt install chromium`.

Data: a fresh, empty database. Ready-made courses, problems and tasks are loaded from the package's `content/`
folder when the module starts. No old data is imported.

## AI service

Its own process on `127.0.0.1:8101`, as a systemd **user** service with `MemoryMax=512M`.
Copy the `AI-Service` folder to the server (not to `~/.local/share/sensei-ai`, the install target), then:

```bash
sudo apt install python3-venv
```

```bash
bash AI-Service/deploy/install.sh
```

The first run creates `~/.config/sensei-ai/env` (mode 600) and stops. Fill in `OPENAI_API_KEY` and
`AI_SERVICE_SECRET`, then run it again. To keep it running after sign-out:
`sudo loginctl enable-linger <user>`.

Settings by name: `OPENAI_API_KEY`, `AI_SERVICE_SECRET`, `OPENAI_MODEL` (default `gpt-6-luna`),
`OPENAI_REASONING_EFFORT`. The optional Kokoro voice is not installed.

Measured: **66 MB** resident when idle, just after start; 82 MB on disk. Memory under real requests was not measured.

## Tested

- Debian 12 container, Node 24.24, Python 3.11.2, Chromium 156, Postgres 16: the unpacked package ran its
  migrations, the module loaded (5 tools), `/me` and `/courses` answered, content was seeded (6 courses,
  12 problems, 4 tasks, 2 languages), the import entry loaded and a PDF report was printed.
  Hina was replaced by a stand-in.
- AI service in the same container: the install script's first run, `/health`, 401 without the secret,
  and the secret accepted.
- Code editor, JavaScript, Python and React preview inside a development Hina on Windows, with the sandbox
  headers imitated by a proxy.

## Not tested

- Installing the package with `hina module install` in a real Linux Hina, or Hina's own package checks on it.
- The sandbox pages as served by commit `31ef999` itself.
- The systemd unit, the memory limit and the install script's second run.
- Any real AI call, speech, resume upload on Linux, the microphone over Tailscale HTTPS.
- A server that is not x86_64. The package must be rebuilt on the server's architecture.
- Backups: none exist yet. A nightly backup of the database and uploaded files is still to be set up.

## Known smaller issues

- `install.sh` does not rebuild its virtual environment after a Python upgrade (delete
  `~/.local/share/sensei-ai/venv` and run it again), and says "Running" without checking the service stayed up.
- The package carries no licence files.
- Code under test can fake its own test results (the same standalone).
