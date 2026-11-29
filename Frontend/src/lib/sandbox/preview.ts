// The document for the live React preview. It runs in an iframe with an opaque
// origin, so the code under test cannot reach the app, and a policy that allows
// only the pinned libraries below: no requests, no form submissions.

const CDN = "https://cdnjs.cloudflare.com/ajax/libs/";
const SCRIPTS = [
  `${CDN}react/18.3.1/umd/react.development.js`,
  `${CDN}react-dom/18.3.1/umd/react-dom.development.js`,
  `${CDN}babel-standalone/7.26.4/babel.min.js`,
];

const POLICY = [
  "default-src 'none'",
  `script-src 'unsafe-inline' 'unsafe-eval' ${SCRIPTS.join(" ")}`,
  "style-src 'unsafe-inline'",
  "img-src data:",
  "form-action 'none'",
].join("; ");

// "<" is escaped so the user's code can never close the script element.
const inline = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c");

export const previewDocument = (code: string) => `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${POLICY}">
<style>body{font-family:system-ui,sans-serif;margin:16px;color:#1c1c1c;background:#fff}
button,input{font:inherit;margin:2px;padding:4px 8px}#error{color:#b91c1c;white-space:pre-wrap}</style>
<div id="root"></div>
<pre id="error" role="alert"></pre>
${SCRIPTS.map((src) => `<script src="${src}"></script>`).join("\n")}
<script>
const fail = (message) => { document.getElementById("error").textContent = String(message); };
addEventListener("error", (event) => fail(event.message));
addEventListener("unhandledrejection", (event) => fail(event.reason));
try {
  const compiled = Babel.transform(${inline(code)}, { presets: ["react"] }).code;
  const hooks = ["useState", "useEffect", "useMemo", "useRef", "useCallback", "useReducer", "useId", "useLayoutEffect"];
  const App = new Function("React", ...hooks, compiled + "\\n;return typeof App === 'function' ? App : null;")(
    React, ...hooks.map((name) => React[name]));
  if (!App) throw new Error("Define a component named App");
  ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));
} catch (error) {
  fail(error.message || error);
}
</script>`;
