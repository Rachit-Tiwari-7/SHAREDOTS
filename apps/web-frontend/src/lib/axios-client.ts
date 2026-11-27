import axios from "axios";
import { APP_ROUTES, PROTECTED_ACCOUNT_ROUTES, isRoutePrefixMatch } from "./routes";

const options = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1",
  withCredentials: true,
  timeout: 10000,
};

const API = axios.create(options);

export const APIRefresh = axios.create(options);
APIRefresh.interceptors.response.use((response) => response);

function isProtectedPath(pathname: string): boolean {
  return (
    isRoutePrefixMatch(pathname, PROTECTED_ACCOUNT_ROUTES) ||
    pathname === APP_ROUTES.dashboard ||
    pathname.startsWith(`${APP_ROUTES.dashboard}/`)
  );
}

API.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const response = error?.response;
    if (response) {
      const { data, status } = response;
      if (data?.errorCode === "AUTH_TOKEN_NOT_FOUND" && status === 401) {
        try {
          await APIRefresh.get("/auth/refresh");
          return APIRefresh(error.config);
        } catch {
          if (typeof window !== "undefined" && isProtectedPath(window.location.pathname)) {
            window.location.href = APP_ROUTES.login;
          }
        }
      }
      return Promise.reject({
        ...data,
        message: data?.message || error.message || "An unexpected error occurred",
      });
    }

    return Promise.reject({
      message:
        error?.message === "Network Error" || !error?.response
          ? "Cannot connect to server. Please ensure the backend server is running on http://localhost:8000."
          : error.message || "An unexpected error occurred",
    });
  },
);

export default API;
