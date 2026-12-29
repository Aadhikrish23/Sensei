// Sensei's screens for Hina: one classic script and stylesheet that borrow
// Hina's React and router. `npm run build:hina`.
import { fileURLToPath, URL } from "node:url";
import autoprefixer from "autoprefixer";
import tailwindcss from "tailwindcss";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { writeSandbox } from "./src/hina/sandboxFiles";
import { scope } from "./src/hina/scopeCss";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

type Rule = { selectors: string[]; parent?: { type: string; name?: string } };
const insideSensei = {
  postcssPlugin: "inside-sensei",
  OnceExit(root: { walkRules(visit: (rule: Rule) => void): void }) {
    root.walkRules((rule) => {
      // Keyframe steps are not selectors.
      if (rule.parent?.type === "atrule" && rule.parent.name?.endsWith("keyframes")) return;
      rule.selectors = rule.selectors.map((selector) => scope(selector));
    });
  },
};

export default defineConfig({
  plugins: [
    react(),
    { name: "sensei-sandbox", closeBundle: () => writeSandbox(path("../Backend/web/dist")) },
  ],
  publicDir: false,
  resolve: { alias: [{ find: /^react-router-dom$/, replacement: path("./src/hina/router.tsx") }] },
  define: { "process.env.NODE_ENV": '"production"' },
  css: { postcss: { plugins: [tailwindcss(), autoprefixer(), insideSensei] } },
  build: {
    outDir: path("../Backend/web/dist"),
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: path("./src/hina/plugin.tsx"),
      formats: ["iife"],
      name: "HinaPluginSensei",
      fileName: () => "plugin.js",
      cssFileName: "plugin",
    },
    rollupOptions: {
      // The router is not listed: it goes to the shim, which takes Hina's copy.
      external: ["react", "react-dom", "react/jsx-runtime"],
      output: {
        globals: {
          react: "HinaShared.React",
          "react-dom": "HinaShared.ReactDOM",
          "react/jsx-runtime": "HinaShared.ReactJSXRuntime",
        },
      },
    },
  },
});
