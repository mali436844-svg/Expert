const TOKEN_KEY = "aj-saloon-token";
const SESSION_COOKIE = "aj_saloon_session_v2";

export function saveSessionToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  const secure = window.location.protocol === "https:";
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=2592000; ${secure ? "Secure; SameSite=None; Partitioned" : "SameSite=Lax"}`;
}

export function clearSessionToken() {
  localStorage.removeItem(TOKEN_KEY);
  const secure = window.location.protocol === "https:";
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; ${secure ? "Secure; SameSite=None; Partitioned" : "SameSite=Lax"}`;
}

export function sessionToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function authHeaders(init?: HeadersInit) {
  const headers = new Headers(init);
  const token = sessionToken();
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  if (token && !headers.has("X-AJ-Session")) headers.set("X-AJ-Session", token);
  return headers;
}

export function withSession(input: string) {
  const token = sessionToken();
  if (!token || input.includes("aj_session=")) return input;
  return `${input}${input.includes("?") ? "&" : "?"}aj_session=${encodeURIComponent(token)}`;
}

export function apiFetch(input: string, init: RequestInit = {}) {
  return fetch(withSession(input), {
    ...init,
    headers: authHeaders(init.headers),
    cache: init.cache ?? "no-store",
    credentials: "include",
  });
}
