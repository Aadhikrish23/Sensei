# Code runner and packaging: plan

Spec: ../specs/2026-12-29-sensei-in-hina-design.md, sections 2 and 5, with these later decisions:
AI is its own service on 127.0.0.1:8101 (systemd user unit, memory limit); the server is Debian; PDF
uses the server's Chromium; import is dropped; Hina builds the `sandbox/` headers; do not edit E:\Hina
and do not add a sandbox manifest flag until its name is confirmed.

1. Runner: inside Hina the run and preview frames load `web/dist/sandbox/{run,preview}.html`
   (`sandbox="allow-scripts"`, `event.source` checked); Python, React and Babel files ship there.
   Editor files ship in `web/dist/monaco/vs`, workers as files. Standalone unchanged.
2. Course import is limited to 1 MB inside Hina.
3. PDF: setting `REPORT_BROWSER_PATH`.
4. `Backend/pack.mjs` builds `sensei-<version>.hinapkg` on Linux; `ai-service/deploy/` holds the unit and
   installer. Both are tried in a Debian container, with the AI service's memory measured.
5. One review, then `docs/hina-server-handover.md` for the Hina session.
