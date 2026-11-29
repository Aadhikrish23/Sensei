import axios from "axios";
import tokenServices from "../utils/tokenServices";
import toast from "react-hot-toast";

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

// -----------------------------
// 🔥 Error helper
// -----------------------------
const showError = async (error: any) => {
  let data = error?.response?.data;

  if (data instanceof Blob) {
    data = await data
      .text()
      .then(JSON.parse)
      .catch(() => null);
  }

  const message =
    data?.message ||
    data?.errors?.[0] ||
    error?.message ||
    "Something went wrong";

  toast.error(message);
};

// -----------------------------
// 🔥 Refresh control
// -----------------------------
let isRefreshing = false;
let refreshPromise: Promise<any> | null = null;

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
    if (error.response?.status === 401 && !isAuthRoute) {
      if (originalRequest?._retry) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        // 🔒 Wait if refresh already happening
        if (isRefreshing && refreshPromise) {
          await refreshPromise;
        } else {
          isRefreshing = true;

          refreshPromise = axios.post(
            `${API_BASE_URL}/api/auth/refresh`,
            {},
            { withCredentials: true }
          );

          const res = await refreshPromise;

          const newToken = res.data.Data.accessToken;

          tokenServices.setToken(newToken);

          apiClient.defaults.headers.common[
            "Authorization"
          ] = `Bearer ${newToken}`;
        }

        // 🔁 Retry original request
        const token = tokenServices.getToken();
        if (token) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${token}`;
        }

        return apiClient(originalRequest);
      } catch (refreshError) {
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
    if (error.response?.status !== 401) {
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