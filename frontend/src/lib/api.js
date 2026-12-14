// Single place for talking to the backend.
// Development: requests go to the CRA proxy (package.json "proxy" → http://localhost:5000).
// Production: set REACT_APP_API_URL to the deployed backend. There is deliberately no
// hard-coded production fallback, so local testing can never write to live data.
export const API_BASE = process.env.REACT_APP_API_URL || "";

const TOKEN_KEY = "rb_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export async function api(path, { method = "GET", body, form, query, signal } = {}) {
  const url = new URL(`${API_BASE}/api${path}`, window.location.origin);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "" && v !== false) url.searchParams.set(k, Array.isArray(v) ? v.join(",") : v);
    }
  }
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(API_BASE ? url.toString() : url.pathname + url.search, { method, headers, body: payload, signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Can't reach the server. Check your internet connection and try again.", 0);
  }
  let data = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError((data && data.error) || `Something went wrong (${res.status})`, res.status, data);
  }
  return data;
}

export const assetUrl = (u) => (!u ? "" : /^https?:/.test(u) ? u : `${API_BASE}${u}`);
