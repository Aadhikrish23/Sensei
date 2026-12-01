import type { CapacitorConfig } from "@capacitor/cli";

// A "local" build talks to a server on a computer over a USB cable, which has no
// certificate, so the app's own pages are served over http to match.
const local = process.env.SENSEI_LOCAL === "1";

const config: CapacitorConfig = {
  appId: "site.senseiai.app",
  appName: "Sensei",
  webDir: "www",
  server: { androidScheme: local ? "http" : "https" },
  // The page colour, so no white shows before the page has drawn.
  backgroundColor: "#0b0b0c",
  // "DARK" means light icons for a dark app, whatever the phone is set to.
  plugins: { SystemBars: { style: "DARK" } },
};

export default config;
