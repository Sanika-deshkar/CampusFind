import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TOKEN_STORAGE_KEY, api, setUnauthorizedHandler } from "../lib/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const [sessionError, setSessionError] = useState("");
  const [verifyAttempt, setVerifyAttempt] = useState(0);

  // Avoid an extra GET /auth/me right after login/register since those already return `user`.
  const skipNextVerifyRef = useRef(false);

  const clearLocalSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    skipNextVerifyRef.current = false;
    setToken(null);
    setUser(null);
    setSessionError("");
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    const activeToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (activeToken) {
      // Best-effort server-side revocation (bumps tokenVersion).
      api.post("/auth/logout", undefined, {
        headers: { Authorization: `Bearer ${activeToken}` },
        skipAuthReset: true
      }).catch(() => {});
    }
    clearLocalSession();
  }, [clearLocalSession]);

  // Automatically sign out if any authenticated API call returns 401 (expired/invalid JWT).
  useEffect(() => {
    setUnauthorizedHandler(clearLocalSession);
    return () => setUnauthorizedHandler(null);
  }, [clearLocalSession]);

  // Restore user session on initial load / browser refresh when a token exists.
  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      setSessionError("");
      return undefined;
    }

    if (skipNextVerifyRef.current) {
      skipNextVerifyRef.current = false;
      setIsLoading(false);
      setSessionError("");
      return undefined;
    }

    let isCurrent = true;
    setIsLoading(true);
    setSessionError("");
    api.get("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
      skipAuthReset: true
    })
      .then((body) => {
        if (isCurrent) setUser(body.user);
      })
      .catch((error) => {
        if (!isCurrent) return;
        // Only clear the stored token on an actual 401 auth rejection, not temporary network/5xx errors.
        if (error.status === 401) {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        } else {
          setSessionError(error.message || "Unable to verify your session right now.");
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [token, verifyAttempt]);

  const retrySession = useCallback(() => {
    setVerifyAttempt((n) => n + 1);
  }, []);

  const saveSession = (session) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    skipNextVerifyRef.current = true;
    setToken(session.token);
    setUser(session.user);
    setSessionError("");
    setIsLoading(false);
  };

  const login = async (email, password) => {
    const session = await api.post("/auth/login", { email, password });
    saveSession(session);
    return session.user;
  };

  const register = async (name, email, password) => {
    const session = await api.post("/auth/register", { name, email, password });
    saveSession(session);
    return session.user;
  };

  const value = {
    user,
    token,
    isLoading,
    sessionError,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
    retrySession
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
