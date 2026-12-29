// Where the run and preview frames come from. On its own Sensei writes them
// into the frame. Inside Hina the page's rules would follow them there, so they
// are served files with rules of their own.
let folder: string | null = null;

export const setSandbox = (url: string) => {
  folder = url;
};
export const sandboxFolder = () => folder;

// The editor starts its helpers from `blob:` addresses by default, which Hina's
// rules refuse, so inside Hina each comes from a file.
let workers: string | null = null;
const WORKERS: Record<string, string> = {
  typescript: "ts", javascript: "ts", json: "json",
  css: "css", scss: "css", less: "css",
  html: "html", handlebars: "html", razor: "html",
};

export const setEditorWorkers = (url: string) => {
  workers = url;
};
export const editorEnvironment = () =>
  workers === null
    ? null
    : { getWorker: (_id: string, label: string) => new Worker(`${workers}${WORKERS[label] ?? "editor"}.js`) };
