import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { api, setApiToken } from "./api";
import { loadApiBaseUrl } from "./server";
import { queryClient } from "./query";
import type { Role, User } from "./types";

const STORAGE_KEY = "mydoc.session.v1";

type Persisted = { token: string; user: User; role: Role; activeBranchId: number | null };

async function readPersisted(): Promise<Persisted | null> {
  try {
    const raw =
      Platform.OS === "web"
        ? globalThis.localStorage?.getItem(STORAGE_KEY)
        : await SecureStore.getItemAsync(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Persisted) : null;
  } catch {
    return null;
  }
}

async function writePersisted(value: Persisted | null) {
  try {
    if (Platform.OS === "web") {
      if (value) globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(value));
      else globalThis.localStorage?.removeItem(STORAGE_KEY);
      return;
    }
    if (value) await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(value));
    else await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    /* сессия проживёт до перезапуска */
  }
}

type SessionState = {
  ready: boolean;
  token: string | null;
  user: User | null;
  role: Role | null;
  activeBranchId: number | null;
  loading: boolean;

  bootstrap: () => Promise<void>;
  loginPassword: (phone: string, password: string, role: Role) => Promise<void>;
  requestOtp: (phone: string) => Promise<string | undefined>;
  loginOtp: (phone: string, code: string, role: Role) => Promise<void>;
  switchRole: (role: Role) => Promise<void>;
  setActiveBranch: (id: number | null) => void;
  logout: () => Promise<void>;
};

export const useSession = create<SessionState>((set, get) => ({
  ready: false,
  token: null,
  user: null,
  role: null,
  activeBranchId: null,
  loading: false,

  async bootstrap() {
    await loadApiBaseUrl();
    const persisted = await readPersisted();
    if (!persisted?.token) {
      set({ ready: true });
      return;
    }
    setApiToken(persisted.token);
    try {
      const { user } = await api<{ user: User }>("/api/me");
      set({
        ready: true,
        token: persisted.token,
        user,
        role: user.sessionRole,
        activeBranchId: persisted.activeBranchId ?? user.branchIds[0] ?? null,
      });
    } catch {
      setApiToken(null);
      await writePersisted(null);
      set({ ready: true });
    }
  },

  async loginPassword(phone, password, role) {
    set({ loading: true });
    try {
      const res = await api<{ token: string; user: User }>("/api/auth/login", {
        method: "POST",
        body: { phone, password, role },
      });
      setApiToken(res.token);
      queryClient.clear();
      const activeBranchId = res.user.branchIds?.[0] ?? null;
      await writePersisted({ token: res.token, user: res.user, role: res.user.sessionRole, activeBranchId });
      set({ loading: false, token: res.token, user: res.user, role: res.user.sessionRole, activeBranchId });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  async requestOtp(phone) {
    set({ loading: true });
    try {
      const res = await api<{ demoCode?: string }>("/api/auth/otp/request", { method: "POST", body: { phone } });
      set({ loading: false });
      return res.demoCode;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  async loginOtp(phone, code, role) {
    set({ loading: true });
    try {
      const res = await api<{ token: string; user: User }>("/api/auth/otp/verify", {
        method: "POST",
        body: { phone, code, role },
      });
      setApiToken(res.token);
      queryClient.clear();
      const activeBranchId = res.user.branchIds?.[0] ?? null;
      await writePersisted({ token: res.token, user: res.user, role: res.user.sessionRole, activeBranchId });
      set({ loading: false, token: res.token, user: res.user, role: res.user.sessionRole, activeBranchId });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  async switchRole(role) {
    const current = get();
    if (!current.token) return;
    const res = await api<{ user: User }>("/api/auth/switch-role", { method: "POST", body: { role } });
    queryClient.clear();
    await writePersisted({ token: current.token, user: res.user, role, activeBranchId: current.activeBranchId });
    set({ user: res.user, role });
  },

  setActiveBranch(id) {
    const { token, user, role } = get();
    set({ activeBranchId: id });
    if (token && user && role) void writePersisted({ token, user, role, activeBranchId: id });
  },

  async logout() {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    setApiToken(null);
    queryClient.clear();
    await writePersisted(null);
    set({ token: null, user: null, role: null, activeBranchId: null });
  },
}));
