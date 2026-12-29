import axios, { type AxiosAdapter, type AxiosError } from "axios";
import tokenServices from "../utils/tokenServices";
import toast from "react-hot-toast";
import { currentOwner } from "../utils/saved";
import { oneAtATime } from "../utils/otherTabs";
import { sessionEnded } from "../utils/sessionEnded";

declare module "axios" {
  export interface AxiosRequestConfig {
    // A background request: failing it is not worth telling the user.
    silent?: boolean;
  }
}

type ErrorBody = { message?: string; detail?: string; errors?: string[] };

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const apiClient = axios.create({
  baseURL: API_BASE_URL + "/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
  timeout: 60000,
});

// Inside Hina its fetch carries the requests and keeps the person signed in,
// so Sensei's own session is never refreshed there.
let hosted = false;
export const hostedBy = (baseUrl: string, adapter: AxiosAdapter) => {
  hosted = true;
  apiClient.defaults.baseURL = baseUrl;
  apiClient.defaults.adapter = adapter;
};

// In Hina there is no Sensei token: whoever sees the page is signed in.
export const signedIn = () => hosted || !!tokenServices.getToken();

// -----------------------------
// 🔥 Error helper
// -----------------------------
// Used when the server gave no words of its own.
const whatHappened = (failure: AxiosError<ErrorBody | Blob>) => {
  if (!axios.isAxiosError(failure)) return "Something went wrong";
  if (failure.code === "ECONNABORTED" || failure.code === "ETIMEDOUT") {
    return "Sensei took too long to answer. Please try again.";
  }
  if (!failure.response) {
    return "We couldn't reach Sensei. Check your connection and try again.";
  }
  return failure.response.status === 429
    ? "Too many requests just now. Wait a few minutes and try again."
    : "Something went wrong. Please try again.";
};

const showError = async (error: unknown) => {
  const failure = error as AxiosError<ErrorBody | Blob>;
  let data: unknown = failure?.response?.data;

  if (data instanceof Blob) {
    data = await data
      .text()
      .then(JSON.parse)
      .catch(() => null);
  }

  const body = data as ErrorBody | undefined;
  const message =
    body?.message ||
    body?.detail ||
    body?.errors?.[0] ||
    whatHappened(failure);

  toast.error(message, { id: message });
};

// -----------------------------
// 🔥 Refresh control
// -----------------------------
let isRefreshing = false;
let refreshPromise: Promise<{ data: { Data: { accessToken: string; id: string } } }> | null = null;

// -----------------------------
// 🔥 Response Interceptor
// -----------------------------
apiClient.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    const url = (originalRequest?.url || "").toLowerCase();

    const isAuthRoute =
      url.includes("auth/login") ||
      url.includes("auth/refresh") ||
      url.includes("auth/logout");

    // 🚨 Handle only NON-auth 401 errors
    if (error.response?.status === 401 && !isAuthRoute && !hosted) {
      if (originalRequest?._retry) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      const owner = currentOwner();

      try {
        let refreshed;
        // 🔒 Wait if refresh already happening
        if (isRefreshing && refreshPromise) {
          refreshed = await refreshPromise;
        } else {
          isRefreshing = true;

          refreshPromise = oneAtATime(() =>
            axios.post(
              `${API_BASE_URL}/api/auth/refresh`,
              {},
              // Other tabs may be waiting for it.
              { withCredentials: true, timeout: 60000 }
            )
          );

          refreshed = await refreshPromise;

          // Signed out in another tab meanwhile: this page is on its way out.
          if (owner && !currentOwner()) return Promise.reject(error);

          const newToken = refreshed.data.Data.accessToken;

          tokenServices.setToken(newToken);

          apiClient.defaults.headers.common[
            "Authorization"
          ] = `Bearer ${newToken}`;
        }

        // Someone else signed in from another tab. This page still shows the
        // work of whoever was here before, so it starts again as them.
        if (owner && refreshed.data.Data.id !== owner) {
          window.location.reload();
          return new Promise(() => {});
        }

        // 🔁 Retry original request
        const token = tokenServices.getToken();
        if (token) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${token}`;
        }

        return apiClient(originalRequest);
      } catch (refreshError) {
        // Too many requests, or no answer: the session may well still hold.
        if (!sessionEnded(refreshError)) {
          if (!originalRequest.silent) showError(refreshError);
          return Promise.reject(refreshError);
        }

        // ❌ Refresh failed → logout
        tokenServices.clearToken();
        tokenServices.triggerLogout();

        toast.error("Session expired, please login again");

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
        refreshPromise = null;
      }
    }

    // 🔥 IMPORTANT: Do NOT override login errors
    if (isAuthRoute) {
      showError(error);
      return Promise.reject(error);
    }

    // 🔥 Other errors
    if ((hosted || error.response?.status !== 401) && !originalRequest?.silent) {
      showError(error);
    }

    return Promise.reject(error);
  }
);

// -----------------------------
// 🔥 Request Interceptor
// -----------------------------
apiClient.interceptors.request.use(
  (config) => {
    const token = tokenServices.getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    showError(error);
    return Promise.reject(error);
  }
);

export default apiClient;