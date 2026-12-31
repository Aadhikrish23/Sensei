# Sensei on the Hina server: handover

For the Hina session. 2026-12-31. Everything here is merged into `main`.

## The packages

Version **1.2.0** (2026-12-31, from `main` after PR #41), in `E:\Sensei-content\dist-package\`:

| File | Size | Unpacked (not measured) | SHA-256 begins |
| --- | --- | --- | --- |
| `sensei-1.2.0-linux-x64.hinapkg` | 86 MB | | `f28babb2bda7ed5e` |
| `sensei-1.2.0-win32-x64.hinapkg` | 88 MB | | `374e1876a540736f` |

The 1.0.0 and 1.1.0 files in the same folder are old; do not use them.

Put them in the store:

```bash
hina store add sensei-1.2.0-linux-x64.hinapkg --for linux-x64
```

```bash
hina store add sensei-1.2.0-win32-x64.hinapkg --for win32-x64
```

Build again (on the kind of machine it is for): `node Backend/pack.mjs <output folder>`. Raise `version` in
`Backend/hina.module.json` for every new build.

## What Connect needs

Nothing typed. No setting is required, so no keys form appears, and Sensei works with its AI features off.
Needs Hina `4dc3287` or later (`web.sandbox` and Connect).

For the extras, once, on the server:

**PDF reports** need a browser. Sensei finds `/usr/bin/chromium`, or Edge or Chrome on Windows.

```bash
sudo apt install chromium
```

**AI features** need Sensei's AI service. It is not inside the package: copy the `AI-Service` folder from the
repository to the server (not to `~/.local/share/sensei-ai`, the install target), then:

```bash
sudo apt install python3-venv
```

```bash
bash AI-Service/deploy/install.sh
```

The first run creates `~/.config/sensei-ai/env` (mode 600) and stops. The owner fills in `OPENAI_API_KEY` and
`AI_SERVICE_SECRET`, then runs it again. To keep it running after sign-out:

```bash
sudo loginctl enable-linger $USER
```

Then give Sensei the same secret, and restart Hina:

```bash
hina module config sensei AI_SERVICE_SECRET --ask
```

The Connect form only appears while a required setting is missing, so this one is set by command.

## Settings

| Key | Secret | Empty means |
| --- | --- | --- |
| `AI_SERVICES_URL` | no | `http://127.0.0.1:8101`, where the install script listens |
| `AI_SERVICE_SECRET` | yes | AI calls are refused by the service |
| `REPORT_BROWSER_PATH` | no | found automatically |
| `AI_DAILY_LIMIT`, `AI_DAILY_TOTAL_LIMIT` | no | the built-in limits |

Data starts empty. Ready-made courses, problems and tasks load from the package's `content/` folder.

## Course files over 1 MB

Fixed in Sensei: the file is sent as `application/vnd.sensei.course+json`, which Hina's JSON parser leaves
alone, and Sensei's own parser takes up to 3 MB.

## Speech

Reading questions aloud is mounted. The voice is an add-on to the AI service: run `bash deploy/install.sh --voice`
once (updates keep it). It needs Python 3.10 or newer, about 330 MB more memory (the script raises `MemoryMax`
to 1G) and downloads a 92 MB model on first use. Without it the browser's own voice reads.

## Tested

1.2.0 (2026-12-31), Windows only: upgrade from 1.1.0 in a throwaway Hina (`edc731b` run from source,
temporary Postgres). The store offered 1.2.0, the owner's update applied it, and after a restart Sensei was
still connected, no rows were lost, an item finished under 1.1.0 was due for revision, 250 problems loaded
and the screen files were served.

The list below is from 1.1.0.

- Both packages, on Hina `4dc3287` run from source with a real store: `store add`, Connect, ready, then `/me`,
  `/courses`, a 1.5 MB course import, the screen files, the import entry, and a PDF report. Windows with the
  local Postgres and Edge; Linux in a Debian container with Postgres 16 and Chromium.
- Conformance kit at `4dc3287`, with a database: 21 passed, 0 failed, 11 skipped.
- Backend tests: 267 passed (33 files). Frontend: 23 passed, lint clean.
- Earlier (1.0.0): the AI service install script's first run, `/health`, and the secret check, on Debian.

## Not tested

- The real server: no `hina store add`, Connect or update there, and no installed (packaged) Hina on either system.
- The 1.2.0 Linux package: built and its contents checked, never installed.
- Using the screens in a browser with this build.
- The sandbox pages, editor and React preview with this build (tried with 1.0.0 behind imitated headers).
- The systemd unit, the memory limit, the install script's second run, and any real AI call.
- Speech, resume upload on Linux, the microphone over Tailscale HTTPS, anything but x86_64.
- Backups: none exist yet.

## Known issues

- Forms in the code sandbox need Hina `a119e94` or later.
- Code under test can no longer post its own results. A determined Python solution could still tamper with
  the runner, which only cheats the person running it.
