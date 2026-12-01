// Sensei as a desktop app: the website, loaded from inside the app, with the
// voice made on this computer.
import { app, BrowserWindow, ipcMain, nativeTheme, net, protocol, session, shell } from "electron";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { worker } from "./worker.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const renderer = path.resolve(here, "../renderer");
const ORIGIN = "app://sensei";
const VOICES = new Set(["af_heart", "af_bella", "am_michael", "am_fenrir", "bf_emma", "bm_george"]);
const smoke = process.argv.includes("--smoke");

// A separate profile keeps test runs away from the real one.
if (process.env.SENSEI_PROFILE) app.setPath("userData", process.env.SENSEI_PROFILE);

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

// ---------------------------------------------------------------- speech

let window = null;
let voice = null;
let listener = null;

const startSpeech = () => {
  const data = [app.getPath("userData")];
  const report = (channel) => (percent) => window?.webContents.send(channel, percent);
  voice = worker(path.join(here, "voice.js"), data, { onDownload: report("voice:download") });
  // Whisper holds about a gigabyte, so it is let go when not in use.
  listener = worker(path.join(here, "listen.js"), data, { onDownload: report("listen:download"), idleMs: 5 * 60 * 1000 });
};

// Only the app's own page may ask, never a frame inside it.
const fromTheApp = (event) =>
  event.senderFrame === event.sender.mainFrame && event.senderFrame.url.startsWith(`${ORIGIN}/`);

ipcMain.handle("voice:speak", async (event, request) => {
  if (!fromTheApp(event)) throw new Error("Not allowed");
  const { text, voice: name, speed } = request ?? {};
  if (typeof text !== "string" || !text.trim() || text.length > 400) throw new Error("Bad text");
  if (!VOICES.has(name) || !(speed >= 0.7 && speed <= 1.5)) throw new Error("Bad voice");
  return (await voice.ask({ text, voice: name, speed })).audio;
});

// Half a minute of 16 kHz speech at most.
const MAX_SAMPLES = 16000 * 30;

ipcMain.handle("listen:transcribe", async (event, samples) => {
  if (!fromTheApp(event)) throw new Error("Not allowed");
  if (!(samples instanceof Float32Array) || !samples.length || samples.length > MAX_SAMPLES) {
    throw new Error("Bad audio");
  }
  return (await listener.ask({ samples })).text;
});

// ---------------------------------------------------------------- window

const open = () => {
  window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    show: !smoke,
    autoHideMenuBar: true,
    title: "Sensei",
    // The page colour, so no white shows before the page has drawn.
    backgroundColor: "#0b0b0c",
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  // Course links and the like belong in the person's own browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith(`${ORIGIN}/`)) return;
    event.preventDefault();
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
  });
  window.on("closed", () => (window = null));
  window.loadURL(`${ORIGIN}/dashboard`);
  return window;
};

const serve = (request) => {
  let file = path.join(renderer, decodeURIComponent(new URL(request.url).pathname));
  // Any address that isn't a file inside the app is a page of the app.
  if (!file.startsWith(renderer + path.sep) || !existsSync(file) || statSync(file).isDirectory()) {
    file = path.join(renderer, "index.html");
  }
  return net.fetch(pathToFileURL(file).toString());
};

// A second launch hands over to the first.
if (!app.requestSingleInstanceLock()) app.exit(0);
app.on("second-instance", () => {
  if (window?.isMinimized()) window.restore();
  window?.focus();
});

app.whenReady().then(async () => {
  // The app is dark only, and so are the title bar and menus around it.
  nativeTheme.themeSource = "dark";
  if (!existsSync(path.join(renderer, "index.html"))) {
    console.error("The website is missing. Run: npm run renderer");
    app.exit(1);
    return;
  }
  protocol.handle("app", serve);
  // The app's own page may use the microphone, for spoken answers, and copy
  // text. Nothing else is granted.
  const permitted = (permission, url, types = []) =>
    permission === "clipboard-sanitized-write" ||
    (permission === "media" && url.startsWith(ORIGIN) && !types.includes("video"));
  session.defaultSession.setPermissionRequestHandler((_contents, permission, allow, details) =>
    allow(permitted(permission, details.requestingUrl ?? "", details.mediaTypes)),
  );
  session.defaultSession.setPermissionCheckHandler((_contents, permission, origin, details) =>
    permitted(permission, origin, details.mediaType === "video" ? ["video"] : []),
  );
  startSpeech();
  open();

  if (smoke) {
    const { run } = await import("./smoke.js");
    app.exit((await run(window)) ? 0 : 1);
  }
});

app.on("window-all-closed", () => app.quit());
app.on("quit", () => {
  voice?.stop();
  listener?.stop();
});
