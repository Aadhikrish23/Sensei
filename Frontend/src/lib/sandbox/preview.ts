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

// Code that holds the page this long without a pause is stopped.
const LIMIT_MS = 2000;

// What the frame tells the page: whether the libraries arrived.
export const PREVIEW_READY = "sensei-preview-ready";
export const PREVIEW_UNAVAILABLE = "sensei-preview-unavailable";

// "<" is escaped so the user's code can never close the script element.
const inline = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c");

// Everything around the code under test. `code` is where it comes from.
const page = (scripts: string, start: string) => `<!doctype html>
<meta charset="utf-8">
<style>body{font-family:system-ui,sans-serif;margin:16px;color:#1c1c1c;background:#fff}
button,input{font:inherit;margin:2px;padding:4px 8px}#error{color:#b91c1c;white-space:pre-wrap}</style>
<div id="root"></div>
<pre id="error" role="alert"></pre>
${scripts}
<script>
const fail = (message) => { document.getElementById("error").textContent = String(message); };
// Errors raised inside a library reach us masked; keep a clearer one if shown.
addEventListener("error", (event) => {
  if (event.message !== "Script error." || !document.getElementById("error").textContent) fail(event.message);
});
addEventListener("unhandledrejection", (event) => fail(event.reason));
let busySince = 0;
// A message, not a timer: background tabs delay timers.
const idle = new MessageChannel();
idle.port1.onmessage = () => { busySince = 0; };
window.__guard = () => {
  if (!busySince) {
    busySince = Date.now();
    // Runs only once the code lets go, which starts the next count afresh.
    idle.port2.postMessage(0);
  } else if (Date.now() - busySince > ${LIMIT_MS}) {
    const message = "Stopped: a loop or recursion ran too long";
    fail(message);
    throw new Error(message);
  }
};
// Calls the guard on every loop pass and function call in the user's code.
const guard = ({ types: t }) => {
  const add = (path) => {
    const body = path.get("body");
    const call = t.expressionStatement(t.callExpression(
      t.memberExpression(t.identifier("window"), t.identifier("__guard")), []));
    if (body.isBlockStatement()) body.unshiftContainer("body", call);
    else if (body.isExpression()) body.replaceWith(t.blockStatement([call, t.returnStatement(body.node)]));
    else body.replaceWith(t.blockStatement([call, body.node]));
  };
  return { visitor: { Loop: add, Function: add } };
};
const arrived = window.React && window.ReactDOM && window.Babel;
parent.postMessage(arrived ? "${PREVIEW_READY}" : "${PREVIEW_UNAVAILABLE}", "*");
const show = (code) => { try {
  const compiled = Babel.transform(code, { presets: ["react"], plugins: [guard] }).code;
  const hooks = ["useState", "useEffect", "useMemo", "useRef", "useCallback", "useReducer", "useId", "useLayoutEffect"];
  const App = new Function("React", ...hooks, compiled + "\\n;return typeof App === 'function' ? App : null;")(
    React, ...hooks.map((name) => React[name]));
  if (!App) throw new Error("Define a component named App");
  ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));
} catch (error) {
  fail(error.message || error);
} };
${start}
</script>`;

const tags = (sources: string[]) => sources.map((src) => `<script src="${src}"></script>`).join("\n");

export const previewDocument = (code: string) =>
  page(tags(SCRIPTS), `if (arrived) show(${inline(code)});`).replace(
    '<meta charset="utf-8">',
    `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${POLICY}">`,
  );

// The served page for Hina: the code arrives as a message once it has loaded.
export const PREVIEW_LOADED = "sensei-preview-loaded";
export const PREVIEW_CODE = "sensei-preview-code";
export const servedPreview = () =>
  page(
    tags(["react.js", "react-dom.js", "babel.js"]),
    `let shown = false;
addEventListener("message", ({ source, data }) => {
  if (source !== parent || shown || data?.type !== "${PREVIEW_CODE}") return;
  shown = true;
  if (arrived) show(data.code);
});
parent.postMessage("${PREVIEW_LOADED}", "*");`,
  );
