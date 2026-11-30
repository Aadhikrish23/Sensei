// Builds the website, puts it in the app and makes a debug APK.
//   node scripts/build-apk.js           server from VITE_API_BASE_URL (https)
//   node scripts/build-apk.js --local   server on this computer, over USB
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = { ...process.env };

if (process.argv.includes("--local")) {
  env.SENSEI_LOCAL = "1";
  env.VITE_API_BASE_URL = "http://localhost:5000";
} else if (!env.VITE_API_BASE_URL?.startsWith("https://")) {
  console.error("Set VITE_API_BASE_URL to your https server, or use --local.");
  process.exit(1);
}

const run = (command, cwd = root) => {
  const { status } = spawnSync(command, { cwd, env, stdio: "inherit", shell: true });
  if (status !== 0) process.exit(status ?? 1);
};

run("npm run web");
run("npx cap sync android");
// Named with its folder: Windows does not always search the current one.
run(process.platform === "win32" ? ".\\gradlew.bat assembleDebug" : "./gradlew assembleDebug", path.join(root, "android"));
console.log("APK: android/app/build/outputs/apk/debug/app-debug.apk");
