// ═══════════════════════════════════════════════════════
// store/useUserStore.ts — State Management (Auth + Profil)
// Menggunakan React Context + AsyncStorage (tanpa library tambahan)
// ═══════════════════════════════════════════════════════

import type { AuthState, UserProfile } from "@/types";
import { logoutUser as firebaseLogoutUser } from "@/utils/firebaseAuth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

// ── Storage Keys ─────────────────────────────────────
const KEYS = {
  USER: "@lamahu:user",
  AUTH: "@lamahu:auth",
  PHONE: "@lamahu:phone",
  ACCOUNTS: "@lamahu:accounts",
} as const;

// ── Default State ─────────────────────────────────────
const DEFAULT_STATE: AuthState = {
  isLoggedIn: false,
  isProfileComplete: false,
  user: null,
  phoneNumber: "",
};

// ── Context Types ─────────────────────────────────────
interface StoredAccount {
  identity: string;
  password: string;
  userProfile: UserProfile | null;
}

interface UserStoreContext {
  state: AuthState;
  isLoading: boolean;
  // Auth
  setPhone: (phone: string) => void;
  login: (identity: string, password?: string) => Promise<boolean>;
  register: (identity: string, password: string) => Promise<boolean>;
  logout: () => Promise<boolean>;
  // Profile
  saveProfile: (
    profile: Omit<UserProfile, "id" | "isProfileComplete" | "createdAt">,
  ) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  // Admin
  loginAsAdmin: (email: string, password: string) => Promise<boolean>;
}

// ── Context ───────────────────────────────────────────
const UserStoreCtx = createContext<UserStoreContext | null>(null);

// ── Provider ──────────────────────────────────────────
export function UserStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(DEFAULT_STATE);
  const [accounts, setAccounts] = useState<StoredAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load persisted state on boot
  useEffect(() => {
    (async () => {
      try {
        const [authRaw, userRaw, accountsRaw] = await Promise.all([
          AsyncStorage.getItem(KEYS.AUTH),
          AsyncStorage.getItem(KEYS.USER),
          AsyncStorage.getItem(KEYS.ACCOUNTS),
        ]);
        const auth = authRaw ? JSON.parse(authRaw) : {};
        const user = userRaw ? JSON.parse(userRaw) : null;
        const loadedAccounts = accountsRaw ? JSON.parse(accountsRaw) : [];
        setState({
          isLoggedIn: !!auth.isLoggedIn,
          isProfileComplete: !!auth.isProfileComplete,
          phoneNumber: auth.phoneNumber || "",
          user,
        });
        setAccounts(loadedAccounts);
      } catch {
        // ignore parse errors, start fresh
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(
    async (next: Partial<AuthState>, user?: UserProfile | null) => {
      const merged = { ...state, ...next };
      await AsyncStorage.setItem(
        KEYS.AUTH,
        JSON.stringify({
          isLoggedIn: merged.isLoggedIn,
          isProfileComplete: merged.isProfileComplete,
          phoneNumber: merged.phoneNumber,
        }),
      );
      if (user !== undefined) {
        if (user) await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
        else await AsyncStorage.removeItem(KEYS.USER);
      }
    },
    [state],
  );

  const persistAccounts = useCallback(async (nextAccounts: StoredAccount[]) => {
    setAccounts(nextAccounts);
    await AsyncStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(nextAccounts));
  }, []);

  const setPhone = useCallback((phone: string) => {
    setState((s) => ({ ...s, phoneNumber: phone }));
  }, []);

  const login = useCallback(
    async (identity: string, password?: string): Promise<boolean> => {
      const normalized = identity.trim();
      const account = accounts.find((a) => a.identity === normalized);

      if (!account) {
        return false;
      }

      if (password !== undefined) {
        if (account.password !== password) return false;
      }

      const user = account.userProfile;
      const next: AuthState = {
        isLoggedIn: true,
        isProfileComplete: !!user?.isProfileComplete,
        phoneNumber: normalized,
        user,
      };
      setState(next);
      await persist(next, user ?? null);
      return true;
    },
    [accounts, persist],
  );

  const logout = useCallback(async (): Promise<boolean> => {
    setState(DEFAULT_STATE);

    try {
      await Promise.all([
        AsyncStorage.removeItem(KEYS.AUTH),
        AsyncStorage.removeItem(KEYS.USER),
        AsyncStorage.removeItem(KEYS.PHONE),
      ]);
    } catch (error) {
      console.warn(
        "⚠️ Logout storage cleanup failed, proceeding anyway:",
        error,
      );
      // jangan batalkan logout hanya karena masalah storage
    }

    try {
      await firebaseLogoutUser();
    } catch (error) {
      console.warn(
        "⚠️ Firebase logout failed, proceeding with local logout:",
        error,
      );
    }

    return true;
  }, []);

  const saveProfile = useCallback(
    async (
      profile: Omit<UserProfile, "id" | "isProfileComplete" | "createdAt">,
    ) => {
      const user: UserProfile = {
        ...profile,
        id: `user_${Date.now()}`,
        isProfileComplete: true,
        createdAt: new Date().toISOString(),
      };
      const next = { ...state, isProfileComplete: true, user };
      setState(next);

      const updatedAccounts = accounts.map((account) =>
        account.identity === state.phoneNumber
          ? { ...account, userProfile: user }
          : account,
      );

      await Promise.all([
        AsyncStorage.setItem(KEYS.USER, JSON.stringify(user)),
        AsyncStorage.setItem(
          KEYS.AUTH,
          JSON.stringify({
            isLoggedIn: true,
            isProfileComplete: true,
            phoneNumber: state.phoneNumber,
          }),
        ),
        AsyncStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(updatedAccounts)),
      ]);
      setAccounts(updatedAccounts);
    },
    [accounts, state],
  );

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!state.user) return;
      const updated = { ...state.user, ...updates };
      setState((s) => ({ ...s, user: updated }));
      const updatedAccounts = accounts.map((account) =>
        account.identity === state.phoneNumber
          ? { ...account, userProfile: updated }
          : account,
      );
      await Promise.all([
        AsyncStorage.setItem(KEYS.USER, JSON.stringify(updated)),
        AsyncStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(updatedAccounts)),
      ]);
      setAccounts(updatedAccounts);
    },
    [accounts, state],
  );

  const register = useCallback(
    async (identity: string, password: string): Promise<boolean> => {
      const normalized = identity.trim();
      if (!normalized || !password.trim()) return false;
      const exists = accounts.some((account) => account.identity === normalized);
      if (exists) return false;

      const nextAccount: StoredAccount = {
        identity: normalized,
        password,
        userProfile: null,
      };
      const nextAccounts = [...accounts, nextAccount];
      const nextState: AuthState = {
        isLoggedIn: true,
        isProfileComplete: false,
        phoneNumber: normalized,
        user: null,
      };
      setState(nextState);

      await Promise.all([
        AsyncStorage.setItem(KEYS.ACCOUNTS, JSON.stringify(nextAccounts)),
        AsyncStorage.setItem(
          KEYS.AUTH,
          JSON.stringify({
            isLoggedIn: true,
            isProfileComplete: false,
            phoneNumber: normalized,
          }),
        ),
      ]);
      setAccounts(nextAccounts);
      return true;
    },
    [accounts],
  );

  const loginAsAdmin = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      // Demo: hardcoded admin credentials
      const { APP_CONFIG } = await import("@/constants/Data");
      if (
        email === APP_CONFIG.adminEmail &&
        password === APP_CONFIG.adminPassword
      ) {
        const adminUser: UserProfile = {
          id: "admin_001",
          nama: "Admin Lamahu Tour",
          nomorWA: APP_CONFIG.waAdminNumber,
          asalDaerah: "Gorontalo",
          isProfileComplete: true,
          isAdmin: true,
          createdAt: new Date().toISOString(),
        };
        const next = {
          isLoggedIn: true,
          isProfileComplete: true,
          phoneNumber: "",
          user: adminUser,
        };
        setState(next);
        await AsyncStorage.setItem(
          KEYS.AUTH,
          JSON.stringify({
            isLoggedIn: true,
            isProfileComplete: true,
            phoneNumber: "",
            isAdmin: true,
          }),
        );
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(adminUser));
        return true;
      }
      return false;
    },
    [],
  );

  return React.createElement(
    UserStoreCtx.Provider,
    {
      value: {
        state,
        isLoading,
        setPhone,
        login,
        register,
        logout,
        saveProfile,
        updateProfile,
        loginAsAdmin,
      },
    },
    children,
  );
}

// ── Hook ──────────────────────────────────────────────
export function useUserStore() {
  const ctx = useContext(UserStoreCtx);
  if (!ctx)
    throw new Error("useUserStore must be used inside UserStoreProvider");
  return ctx;
}
