import axios from "axios";

const options = {
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1",
  withCredentials: true,
  timeout: 10000,
};

const API = axios.create(options);

export const APIRefresh = axios.create(options);
APIRefresh.interceptors.response.use((response) => response);

const PROTECTED_PATH_PREFIXES = ["/home", "/sessions", "/dashboard"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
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
            window.location.href = "/login";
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
