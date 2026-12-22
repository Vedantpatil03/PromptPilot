/** Transport shared by JSON APIs, auth operations and protected file fetches. */
export class ApiError extends Error {
  constructor(message, status = null, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

const AUTH_ENDPOINTS = new Set([
  "/auth/me", "/auth/login", "/auth/register", "/auth/logout",
  "/auth/registration/status", "/auth/registration/start", "/auth/registration/complete",
  "/auth/password-reset/status", "/auth/password-reset/start", "/auth/password-reset/complete",
]);

function messageFrom(data, status) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    const messages = data.detail.map((item) => item?.msg).filter(Boolean);
    if (messages.length) return messages.join("; ");
  }
  if (typeof data?.message === "string") return data.message;
  return `API request failed (${status}).`;
}

export function createApiClient({ baseUrl, fetchImpl = (...args) => fetch(...args) }) {
  const base = new URL(baseUrl);
  if (!["http:", "https:"].includes(base.protocol) ||
      base.username || base.password || base.search || base.hash) {
    throw new Error("Invalid API base URL.");
  }
  const prefix = base.pathname.replace(/\/+$/, "");
  let enabled = false;
  let epoch = 0;
  let scope = new AbortController();
  const unauthorizedListeners = new Set();

  function disable() {
    enabled = false;
    epoch += 1;
    scope.abort();
    scope = new AbortController();
  }

  function enable() {
    if (!enabled) {
      disable();
      enabled = true;
    }
  }

  function onUnauthorized(listener) {
    unauthorizedListeners.add(listener);
    return () => unauthorizedListeners.delete(listener);
  }

  function safeEndpoint(path) {
    if (typeof path !== "string" || !path.startsWith("/") ||
        path.startsWith("//") || path.includes("\\") || path.includes("#")) {
      throw new ApiError("Invalid API endpoint.");
    }
    const url = new URL(`${base.origin}${prefix}${path}`);
    if (url.origin !== base.origin || !url.pathname.startsWith(`${prefix}/`)) {
      throw new ApiError("Invalid API endpoint.");
    }
    return url;
  }

  function fileEndpoint(value) {
    let url;
    try { url = new URL(value); } catch { throw new ApiError("Invalid file URL."); }
    const filePrefix = `${prefix}/files/download/`;
    if (url.origin !== base.origin || url.username || url.password ||
        url.search || url.hash || !url.pathname.startsWith(filePrefix) ||
        url.pathname === filePrefix) {
      throw new ApiError("Invalid file URL.");
    }
    return url;
  }

  async function request(url, options, { privateRequest, binary = false, auth = false }) {
    if (privateRequest && !enabled) throw new DOMException("Session unavailable.", "AbortError");
    const version = epoch;
    const signal = privateRequest
      ? AbortSignal.any([scope.signal, ...(options.signal ? [options.signal] : [])])
      : options.signal;

    function checkActive() {
      signal?.throwIfAborted();
      if (privateRequest && (!enabled || version !== epoch)) {
        throw new DOMException("Session changed.", "AbortError");
      }
    }

    checkActive();
    const headers = new Headers(options.headers);
    // Never put session credentials in JavaScript request headers.
    headers.delete("Authorization");
    if (options.body instanceof FormData) {
      headers.delete("Content-Type");
    } else if (typeof options.body === "string" && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (!headers.has("Accept")) headers.set("Accept", binary ? "*/*" : "application/json");

    let response;
    try {
      response = await fetchImpl(url.href, {
        ...options,
        headers,
        signal,
        credentials: "include",
        cache: "no-store",
        redirect: "error",
      });
    } catch (error) {
      checkActive();
      if (error?.name === "AbortError") throw error;
      throw new ApiError("Unable to connect to the PromptPilot backend. Check whether the server is running.");
    }
    checkActive();

    if (privateRequest && response.status === 401) {
      disable();
      for (const listener of unauthorizedListeners) listener();
      throw new ApiError("Your session has expired. Please sign in again.", 401);
    }
    if (binary && response.ok) {
      const blob = await response.blob();
      checkActive();
      return blob;
    }
    if (response.status === 204 || response.status === 205) return null;
    const body = await response.text();
    checkActive();
    let data = null;
    let invalidJson = false;
    if (body.trim()) {
      try { data = JSON.parse(body); } catch { invalidJson = true; }
    }
    if (!response.ok) {
      // Auth error details may not be retained; the backend returns safe messages.
      throw new ApiError(messageFrom(data, response.status), response.status, auth ? null : data);
    }
    if (invalidJson) throw new ApiError("The backend returned an invalid JSON response.", response.status);
    return data;
  }

  function apiRequest(path, options = {}) {
    const url = safeEndpoint(path);
    if (url.pathname.startsWith(`${prefix}/auth/`)) {
      throw new ApiError("Use the authentication service for auth endpoints.");
    }
    return request(url, options, { privateRequest: true });
  }

  function authRequest(path, options = {}) {
    if (!AUTH_ENDPOINTS.has(path)) throw new ApiError("Invalid authentication endpoint.");
    return request(safeEndpoint(path), options, { privateRequest: false, auth: true });
  }

  function fetchPrivateBlob(url, { signal } = {}) {
    return request(fileEndpoint(url), { method: "GET", signal }, {
      privateRequest: true,
      binary: true,
    });
  }

  return { apiRequest, authRequest, fetchPrivateBlob, enable, disable, onUnauthorized };
}
