
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreUser = async () => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user || null);
      } catch (error) {
        console.error("Unable to restore user session:", error);

        localStorage.removeItem("access_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreUser();
  }, []);

  const login = async (credentials) => {
    setLoading(true);

    try {
      const response = await api.post(
        "/auth/login",
        credentials
      );

      const token = response.data.access_token;

      if (!token) {
        throw new Error("Login token was not received.");
      }

      localStorage.setItem("access_token", token);
      setUser(response.data.user || null);

      return response.data;
    } finally {
      setLoading(false);
    }
  };

  const loginWithOAuthToken = async (token) => {
    if (!token) {
      throw new Error("Authentication token is missing.");
    }

    setLoading(true);

    try {
      localStorage.setItem("access_token", token);

      const response = await api.get("/auth/me");

      setUser(response.data.user || null);

      return response.data;
    } catch (error) {
      localStorage.removeItem("access_token");
      setUser(null);

      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Ask the backend to revoke the current token.
      await api.post("/auth/logout");
    } catch (error) {
      // Local logout should still work if the backend is unavailable.
      console.warn(
        "Backend logout request failed. Clearing local session.",
        error
      );
    } finally {
      // Always clear the local session.
      localStorage.removeItem("access_token");
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithOAuthToken,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
