import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => window.localStorage.getItem("campusfind_token"));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return undefined;
    }

    let isCurrent = true;
    api.get("/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((body) => {
        if (isCurrent) setUser(body.user);
      })
      .catch(() => {
        window.localStorage.removeItem("campusfind_token");
        if (isCurrent) {
          setToken(null);
          setUser(null);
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
    window.localStorage.setItem("campusfind_token", session.token);
    setToken(session.token);
    setUser(session.user);
  };

  const login = async (email, password) => {
    const session = await api.post("/auth/login", { email, password });
    saveSession(session);
    return session.user;
  };

  const register = async (email, password) => {
    const session = await api.post("/auth/register", { email, password });
    saveSession(session);
    return session.user;
  };

  const logout = () => {
    window.localStorage.removeItem("campusfind_token");
    setToken(null);
    setUser(null);
  };

  const value = { user, token, isLoading, isAuthenticated: Boolean(user && token), login, register, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
