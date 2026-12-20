const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";
export const TOKEN_STORAGE_KEY = "campusfind_token";

let unauthorizedHandler = null;

// Allows AuthContext to clear React state cleanly when a protected API call returns 401.
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export const apiRequest = async (path, options = {}) => {
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = new Headers(options.headers || {});

  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError("Unable to reach the server. Please check that the backend is running.", 0);
  }

  const body = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const isAuthRoute = path.startsWith("/auth/login") || path.startsWith("/auth/register");
    if (response.status === 401 && !isAuthRoute && !options.skipAuthReset && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(
      body?.error?.message || `Request failed with status ${response.status}`,
      response.status,
      body?.error?.details
    );
  }

  return body;
};

export const api = {
  get: (path, options = {}) => apiRequest(path, options),
  post: (path, data, options = {}) =>
    apiRequest(path, { ...options, method: "POST", body: JSON.stringify(data) }),
  patch: (path, data, options = {}) =>
    apiRequest(path, { ...options, method: "PATCH", body: JSON.stringify(data) }),
  delete: (path, options = {}) =>
    apiRequest(path, { ...options, method: "DELETE" })
};
