import { formatApiError } from "./coins/format.js";

const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export function logoutAndRedirect() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  window.location.replace("/login");
}

export async function apiFetch(path, options = {}) {
  const { errorMessage = "Request failed", ...fetchOptions } = options;

  const accessToken = localStorage.getItem("access_token");
  if (!accessToken) {
    logoutAndRedirect();
    return new Promise(() => {});
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...fetchOptions,
    headers: {
      ...fetchOptions.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    logoutAndRedirect();
    return new Promise(() => {});
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new Error(formatApiError(data?.detail, errorMessage));
  }

  return data;
}