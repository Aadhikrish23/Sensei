// Sensei's API calls, carried by the fetch Hina hands over, which signs them.
import axios, { AxiosError, type AxiosAdapter, type AxiosResponse } from "axios";

export type HostFetch = (path: string, init?: RequestInit) => Promise<Response>;

const body = (response: Response, type?: string) => {
  if (response.ok && type === "blob") return response.blob();
  if (response.ok && type === "arraybuffer") return response.arrayBuffer();
  return response.text().then((text) => {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  });
};

export const hinaAdapter =
  (fetcher: HostFetch): AxiosAdapter =>
  async (config) => {
    const headers = new Headers(config.headers.toJSON() as Record<string, string>);
    const form = config.data instanceof FormData;
    // The browser writes a form's content type, with its boundary.
    if (form || config.data === undefined) headers.delete("content-type");

    const signals = [config.signal as AbortSignal | undefined, config.timeout ? AbortSignal.timeout(config.timeout) : undefined];
    let response: Response;
    try {
      response = await fetcher(axios.getUri(config), {
        method: config.method?.toUpperCase(),
        headers: Object.fromEntries(headers),
        body: config.data,
        signal: AbortSignal.any(signals.filter((s) => !!s)),
      });
    } catch (error) {
      const timedOut = (error as Error).name === "TimeoutError";
      throw new AxiosError((error as Error).message, timedOut ? "ECONNABORTED" : "ERR_NETWORK", config);
    }

    const result: AxiosResponse = {
      data: await body(response, config.responseType),
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers),
      config,
      request: {},
    };
    if (response.ok) return result;
    throw new AxiosError(`Request failed with status code ${response.status}`, "ERR_BAD_RESPONSE", config, {}, result);
  };
