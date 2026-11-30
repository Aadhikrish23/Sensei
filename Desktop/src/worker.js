// One request-and-reply channel to a utility process. The process is started
// when first needed and, if asked, stopped again after a quiet spell to give
// its memory back.
import { utilityProcess } from "electron";

export function worker(file, args, { onDownload, idleMs } = {}) {
  let child = null;
  let nextId = 0;
  let timer = null;
  const waiting = new Map();

  const failAll = (message) => {
    for (const request of waiting.values()) request.reject(new Error(message));
    waiting.clear();
  };

  const stop = () => {
    clearTimeout(timer);
    child?.kill();
    child = null;
  };

  const rest = () => {
    clearTimeout(timer);
    if (idleMs && !waiting.size) timer = setTimeout(stop, idleMs);
  };

  const start = () => {
    const started = utilityProcess.fork(file, args);
    started.on("message", (message) => {
      if (message.type === "download") {
        onDownload?.(message.percent);
        return;
      }
      const request = waiting.get(message.id);
      if (!request) return;
      waiting.delete(message.id);
      if (message.type === "failed") request.reject(new Error(message.message));
      else request.resolve(message);
      rest();
    });
    started.on("exit", () => {
      // An old process that was stopped on purpose must not fail new requests.
      if (child !== started) return;
      child = null;
      failAll("The process stopped unexpectedly");
    });
    return started;
  };

  return {
    ask(data) {
      clearTimeout(timer);
      child ??= start();
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        waiting.set(id, { resolve, reject });
        child.postMessage({ ...data, id });
      });
    },
    stop,
  };
}
