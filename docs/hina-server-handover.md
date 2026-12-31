# Sensei on the Hina server: handover

For the Hina session. 2026-12-30. Branch `feat/hina-connect`, local only: three commits on top of `main`,
which holds PRs #36 to #39. Not pushed.

## The packages

Version **1.1.0**, in `E:\Sensei-content\dist-package\`:

| File | Size | Unpacked | SHA-256 begins |
| --- | --- | --- | --- |
| `sensei-1.1.0-linux-x64.hinapkg` | 86 MB | 282 MB | `89459252c9407157` |
| `sensei-1.1.0-win32-x64.hinapkg` | 88 MB | 288 MB | `7ac387f582f9cd79` |

`sensei-1.0.0.hinapkg` in the same folder is old; do not use it.

Put them in the store:

```bash
hina store add sensei-1.1.0-linux-x64.hinapkg --for linux-x64
```

```bash
hina store add sensei-1.1.0-win32-x64.hinapkg --for win32-x64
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

Speech can be mounted, but is not in this build. It needs `/speech` added to the module's routes and the voice
add-on in the AI service (`requirements-voice.txt`: about 330 MB more memory, so `MemoryMax=512M` would have
to go up, and a 92 MB model download on first use). Without it, reading aloud uses the browser's voice.

## Tested

- Both packages, on Hina `4dc3287` run from source with a real store: `store add`, Connect, ready, then `/me`,
  `/courses`, a 1.5 MB course import, the screen files, the import entry, and a PDF report. Windows with the
  local Postgres and Edge; Linux in a Debian container with Postgres 16 and Chromium.
- Conformance kit at `4dc3287`, with a database: 21 passed, 0 failed, 11 skipped.
- Backend tests: 267 passed (33 files). Frontend: 23 passed, lint clean.
- Earlier (1.0.0): the AI service install script's first run, `/health`, and the secret check, on Debian.

## Not tested

- The real server: no `hina store add` or Connect there, and no installed (packaged) Hina on either system.
- Pressing Connect and using the screens in a browser with this build.
- The sandbox pages, editor and React preview with this build (tried with 1.0.0 behind imitated headers).
- The systemd unit, the memory limit, the install script's second run, and any real AI call.
- Speech, resume upload on Linux, the microphone over Tailscale HTTPS, anything but x86_64.
- Backups: none exist yet.

## Known issues

- Forms are blocked in the code sandbox (Hina's to fix: `allow-forms`).
- `install.sh` deletes its source if run from the target folder, does not rebuild its virtual environment
  after a Python upgrade, and says "Running" without checking the service stayed up.
- Code under test can fake its own test results (the same standalone).
