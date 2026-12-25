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
import { clearWork, currentOwner, setOwner } from "../utils/saved";
import { accountLeft } from "../utils/otherTabs";
import { sessionEnded } from "../utils/sessionEnded";

type AuthContextType = {
  accessToken: string | null;

  user: User | null;

  login: (email: string, password: string) => Promise<string>;
  refresh: () => Promise<void>;
  hasAttemptedRefresh: boolean;
  // The server could not say whether the session still holds.
  unconfirmed: boolean;
  verify: (token: string, password: string) => Promise<void>;
  changePassword: (current: string, password: string) => Promise<void>;
  // Also removes the work this browser keeps for the account.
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

  // The owner first: the pages read their saved work as soon as they show.
  const begin = (userid: string, token: string) => {
    setOwner(userid);
    setAccessToken(token);
    setUser({ userid });
    tokenServices.setToken(token);
    setUnconfirmed(false);
  };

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
    begin(userdata.Data.id, userdata.Data.accessToken);
    return userdata.Status;
  };
  const clearSession = () => {
    setOwner(null);
    setUnconfirmed(false);
    setAccessToken(null);
    setUser(null);
    tokenServices.clearToken();
  };
  const logout = async () => {
    try {
      await auth.userLogout();
    } finally {
      clearWork();
      clearSession();
    }
  };
  // Nobody chose this, so a running interview must survive it.
  const expire = async () => {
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
    begin(userdata.Data.id, userdata.Data.accessToken);
  };
  const refresh = async (): Promise<void> => {
    try {
      if (!tokenServices.getToken()) return;
      const { Data } = await auth.userRefresh();
      if (Data.accessToken && Data.id) begin(Data.id, Data.accessToken);
    } catch (error) {
      // The API client shows the message.
      setUnconfirmed(!sessionEnded(error));
    } finally {
      setHasAttemptedRefresh(true);
    }
  };
  useEffect(() => {
    tokenServices.registerLogout(expire);

    return () => {
      tokenServices.registerLogout(null);
    };
    // Registered once; it only touches state setters and the API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Signing out, or in as someone else, in another tab. Starting again drops
  // everything this page holds, and the saved work is that other tab's to remove.
  useEffect(() => {
    const check = () => {
      if (!accountLeft(currentOwner(), tokenServices.readStored())) return;
      // Nothing is kept from here on, until the page is gone.
      setOwner(null);
      window.location.reload();
    };
    window.addEventListener("storage", check);
    // Back to a page the browser had put aside, which heard nothing meanwhile.
    window.addEventListener("pageshow", check);
    return () => {
      window.removeEventListener("storage", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  const hasInitialized = useRef(false);
  const [hasAttemptedRefresh, setHasAttemptedRefresh] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    refresh();
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <AuthContext.Provider
      value={{
        accessToken,
        user,
        login,
        refresh,
        hasAttemptedRefresh,
        unconfirmed,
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
