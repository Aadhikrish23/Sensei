import { describe, expect, it, vi } from "vitest";
import axios from "axios";
import { setBase, strip, under } from "./paths";
import { hinaAdapter } from "./adapter";
import apiClient from "../api/axios";
import courseApi from "../api/course.api";

describe("links under Hina", () => {
  it("prefixes absolute paths only, once", () => {
    setBase("/app/sensei");
    expect(under("/courses/1?a=1")).toBe("/app/sensei/courses/1?a=1");
    expect(under("/")).toBe("/app/sensei");
    expect(under("edit")).toBe("edit");
    expect(under("/app/sensei/courses")).toBe("/app/sensei/courses");
    expect(under(-1)).toBe(-1);
    expect(under({ pathname: "/mocks", search: "?x=1" })).toEqual({ pathname: "/app/sensei/mocks", search: "?x=1" });
  });

  it("gives pages their own path back", () => {
    setBase("/app/sensei");
    expect(strip("/app/sensei")).toBe("/");
    expect(strip("/app/sensei/reviews")).toBe("/reviews");
  });
});

const calls: { path: string; init: RequestInit }[] = [];
const client = axios.create({
  baseURL: "/m/sensei",
  headers: { "Content-Type": "application/json" },
  adapter: hinaAdapter(async (path, init = {}) => {
    calls.push({ path, init });
    if (path.endsWith("/nope")) return Response.json({ detail: "No route" }, { status: 404 });
    if (path.endsWith("/pdf")) return new Response("%PDF");
    return Response.json({ ok: true });
  }),
});
const last = () => calls.at(-1)!;
const contentType = () => new Headers(last().init.headers).get("content-type");

describe("requests through Hina's fetch", () => {
  it("builds the address with its query", async () => {
    expect((await client.get("/courses", { params: { limit: 2 } })).data).toEqual({ ok: true });
    expect(last().path).toBe("/m/sensei/courses?limit=2");
  });

  it("sends JSON as JSON", async () => {
    await client.post("/courses", { a: 1 });
    expect(last().init.body).toBe('{"a":1}');
    expect(contentType()).toContain("application/json");
  });

  it("leaves a form's content type to the browser", async () => {
    const form = new FormData();
    form.append("Resume", new Blob(["x"]), "a.pdf");
    await client.post("/resumes/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
    expect(last().init.body).toBeInstanceOf(FormData);
    expect(contentType()).toBeNull();
  });

  it("rejects a refusal with its words", async () => {
    await expect(client.get("/nope")).rejects.toMatchObject({ response: { status: 404, data: { detail: "No route" } } });
  });

  it("returns a file as a file", async () => {
    expect((await client.get("/pdf", { responseType: "blob" })).data).toBeInstanceOf(Blob);
  });
});

describe("a course file", () => {
  it("is sent under its own type, which Hina's 1 MB JSON parser leaves alone", async () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
    const before = apiClient.defaults.adapter;
    apiClient.defaults.adapter = client.defaults.adapter;
    await courseApi.importFile({ course: { name: "Big" }, groups: [] } as never).catch(() => {});
    apiClient.defaults.adapter = before;
    vi.unstubAllGlobals();
    expect(contentType()).toBe("application/vnd.sensei.course+json");
    expect(JSON.parse(last().init.body as string).course.name).toBe("Big");
  });
});
