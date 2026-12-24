import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import auth from "../api/auth.api";
import tokenServices from "../utils/tokenServices";

type AuthContextType = {
  accessToken: string | null;

  user: User | null;

  login: (email: string, password: string) => Promise<string>;
  refresh: () => Promise<void>;
  hasAttemptedRefresh: boolean;
  verify: (token: string, password: string) => Promise<void>;
  changePassword: (current: string, password: string) => Promise<void>;
  logout: () => void;
  // Forget the session without calling the server, which no longer knows it.
  clearSession: () => void;
};
interface User {
  userid: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const login = async (email: string, password: string): Promise<string> => {
    const userdata = await auth.userlogin(email, password);

      if (!userdata || !userdata.Data) {
      throw new Error("Login failed");
    }

    // 🟡 Email not verified
    if (!userdata.Data.isEmailVerified) {
      return userdata.Data.status;
    }

    // 🔴 Missing token (critical)
    if (!userdata.Data.accessToken || !userdata.Data.id) {
      throw new Error("Access token missing");
    }
    setAccessToken(userdata.Data.accessToken);
    setUser({ userid: userdata.Data.id });
    tokenServices.setToken(userdata.Data.accessToken);
    return userdata.Status;
  };
  const clearSession = () => {
    setAccessToken(null);
    setUser(null);
    tokenServices.clearToken();
  };
  const logout = async () => {
    try {
      await auth.userLogout();
    } finally {
      clearSession();
    }
  };
  const changePassword = async (current: string, password: string) => {
    const token = await auth.changePassword(current, password);
    setAccessToken(token);
    tokenServices.setToken(token);
  };
  const verify = async (token: string, password: string): Promise<void> => {
    const userdata = await auth.userVerify(token, password);
    if (!userdata.Data.accessToken || !userdata.Data.id) {
      throw new Error("Access token missing");
    }
    setAccessToken(userdata.Data.accessToken);
    setUser({ userid: userdata.Data.id });
    tokenServices.setToken(userdata.Data.accessToken);
  };
  const refresh = async (): Promise<void> => {
    const storedToken = tokenServices.getToken();

    if (!storedToken) {
      setHasAttemptedRefresh(true);
      return;
    }

    const userdata = await auth.userRefresh();
    if (!userdata.Data.accessToken || !userdata.Data.id) {
      throw new Error("Access token missing");
    }
    setAccessToken(userdata.Data.accessToken);
    setUser({ userid: userdata.Data.id });
    tokenServices.setToken(userdata.Data.accessToken);
  };
  useEffect(() => {
    tokenServices.registerLogout(logout);

    return () => {
      tokenServices.registerLogout(null);
    };
    // Registered once; logout only touches state setters and the API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hasInitialized = useRef(false);
  const [hasAttemptedRefresh, setHasAttemptedRefresh] = useState(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initialize = async () => {
  const storedToken = tokenServices.getToken();

  // 🔥 CRITICAL GUARD
  if (!storedToken) {
    setHasAttemptedRefresh(true);
    return;
  }

  try {
    const userdata = await auth.userRefresh();

    if (userdata.Data.accessToken && userdata.Data.id) {
      setAccessToken(userdata.Data.accessToken);
      setUser({ userid: userdata.Data.id });
      tokenServices.setToken(userdata.Data.accessToken);
    }
  } catch {
    // ignore silently
  } finally {
    setHasAttemptedRefresh(true);
  }
};

    initialize();
  }, []);
  return (
    <AuthContext.Provider
      value={{
        accessToken,
        user,
        login,
        refresh,
        hasAttemptedRefresh,
        verify,
        changePassword,
        logout,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
// The hook lives beside its provider; only fast refresh is affected.
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};
