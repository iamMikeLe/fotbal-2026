import axios from "axios";

const baseURL = import.meta.env.VITE_STRAPI_URL || "http://localhost:1337";

export const TOKEN_KEY = "fotbal_jwt";

export const api = axios.create({
  baseURL: `${baseURL}/api`,
  headers: { "Content-Type": "application/json" },
});

// Upload uses multipart; keep a separate helper
export const uploadApi = axios.create({ baseURL: `${baseURL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

uploadApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Absolute URL for Strapi media (handles both relative and absolute)
export function mediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${baseURL}${url}`;
}

// Message Strapi sent with a failed request, if any
export function apiErrorMessage(err: unknown): string | null {
  if (axios.isAxiosError<{ error?: { message?: string } }>(err)) {
    return err.response?.data?.error?.message ?? null;
  }
  return null;
}

// Whether Strapi answered 404, i.e. the thing asked for doesn't exist
// (as opposed to a network error or a server failure).
export function isNotFound(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 404;
}
