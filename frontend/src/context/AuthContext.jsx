import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TOKEN_STORAGE_KEY, api, setUnauthorizedHandler } from "../lib/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));

  // Avoid an extra GET /auth/me right after login/register since those already return `user`.
  const skipNextVerifyRef = useRef(false);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    skipNextVerifyRef.current = false;
    setToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  // Automatically sign out if any authenticated API call returns 401 (expired/invalid JWT).
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore user session on initial load / browser refresh when a token exists.
  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return undefined;
    }

    if (skipNextVerifyRef.current) {
      skipNextVerifyRef.current = false;
      setIsLoading(false);
      return undefined;
    }

    let isCurrent = true;
    setIsLoading(true);
    api.get("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
      skipAuthReset: true
    })
      .then((body) => {
        if (isCurrent) setUser(body.user);
      })
      .catch((error) => {
        // Only clear the stored token on an actual 401 auth rejection, not temporary network/5xx errors.
        if (error.status === 401) {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
          if (isCurrent) {
            setToken(null);
            setUser(null);
          }
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [token]);

  const saveSession = (session) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    skipNextVerifyRef.current = true;
    setToken(session.token);
    setUser(session.user);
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
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
