// Sensei's pages write their links from "/". In Hina they live under a base path.
import type { To } from "react-router-dom";

let base = "";

export const setBase = (next: string) => {
  base = next.replace(/\/$/, "");
};

const prefix = (path: string) =>
  !path.startsWith("/") || path === base || path.startsWith(`${base}/`)
    ? path
    : path === "/"
      ? base
      : base + path;

export function under<T extends To | number>(to: T): T {
  if (typeof to === "string") return prefix(to) as T;
  if (typeof to === "object" && to.pathname) return { ...to, pathname: prefix(to.pathname) } as T;
  return to;
}

export const strip = (pathname: string) =>
  pathname === base ? "/" : pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : pathname;
