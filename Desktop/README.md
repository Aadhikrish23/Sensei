# Sensei desktop

The website packaged with Electron. Questions are read aloud by Kokoro on this
computer; sign-in, data and AI calls go to the Sensei server.

## Run it

Start the backend (and AI service) first, then:

```bash
cd Frontend && npm install
cd ../Desktop && npm install
npm run renderer   # builds the website into the app
npm start
```

To point the app at another server, set `VITE_API_BASE_URL` before
`npm run renderer`. The server already allows the app's `app://sensei` origin.

`npm run smoke` checks that the app loads, speaks, and keeps practice code away
from the computer.

## The voice

The first reading downloads the model (about 310 MB) into the app's data folder.
It is Kokoro-82M (Apache-2.0); its pronunciation step uses eSpeak NG (GPL-3.0).

## Spoken answers

Whisper `base.en` (MIT) writes your speech down on this computer, after each
pause. The first use downloads about 200 MB, and the process is stopped after five
quiet minutes to free its memory.

## Windows installer

```bash
npm run dist
```

This writes `dist/Sensei-Setup-<version>.exe` (about 170 MB). The server address
is fixed when the website is built: set `VITE_API_BASE_URL` first, or the app
will look for a server on the same computer.

The installer is not code-signed, so Windows warns before running it. There is no
automatic update; install a newer version over the old one.
