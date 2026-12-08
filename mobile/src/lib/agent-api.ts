import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { useSyncExternalStore } from "react";
import { API_URL, ApiError } from "./api";

/**
 * Agent sign-in for the app. Tokens live in the phone's secure storage
 * (Keychain on iOS, Keystore on Android) and are sent as `Authorization: Bearer`.
 * The access token lasts an hour and is refreshed quietly; if refreshing fails,
 * the agent is signed out. The password itself is never stored.
 */
type Tokens = { accessToken: string; refreshToken: string; expiresAt: number };
type Auth = { status: "loading" | "signedOut" | "signedIn"; tokens: Tokens | null };

const KEY = "gsp.agent.tokens.v1";
// The web preview has no secure storage: it keeps the session in memory only
const secure = Platform.OS !== "web";
const read = async () => (secure ? SecureStore.getItemAsync(KEY) : null);
const write = async (v: string | null) => {
  if (!secure) return;
  if (v) await SecureStore.setItemAsync(KEY, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
  else await SecureStore.deleteItemAsync(KEY);
};

let auth: Auth = { status: "loading", tokens: null };
const listeners = new Set<() => void>();
const set = (next: Auth) => {
  auth = next;
  listeners.forEach((l) => l());
};
read()
  .then((raw) => set(raw ? { status: "signedIn", tokens: JSON.parse(raw) as Tokens } : { status: "signedOut", tokens: null }))
  .catch(() => set({ status: "signedOut", tokens: null }));

export const useAuth = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => auth,
    () => auth,
  );

async function save(tokens: Tokens | null) {
  await write(tokens ? JSON.stringify(tokens) : null).catch(() => {});
  set(tokens ? { status: "signedIn", tokens } : { status: "signedOut", tokens: null });
}

async function post<T>(path: string, body: unknown, headers: Record<string, string> = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json", ...headers }, body: JSON.stringify(body) });
  } catch {
    throw new ApiError("No connection. Check your internet and try again.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  return data;
}

export async function signIn(email: string, password: string) {
  await save(await post<Tokens>("/api/v1/agent/session", { email, password }));
}

let refreshing: Promise<Tokens | null> | null = null;
function refresh(): Promise<Tokens | null> {
  const t = auth.tokens;
  if (!t) return Promise.resolve(null);
  refreshing ??= post<Tokens>("/api/v1/agent/session/refresh", { refreshToken: t.refreshToken })
    .then(async (n) => {
      await save(n);
      return n;
    })
    .catch(async (e) => {
      // Offline: keep the session and try again later. Refused: sign out.
      if (e instanceof ApiError && e.status === 401) await save(null);
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** A signed-in request; refreshes the token first when it's about to expire, and once more on a 401. */
export async function agentCall<T>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  let t = auth.tokens;
  if (!t) throw new ApiError("Please sign in.", 401);
  if (t.expiresAt - 60 < Date.now() / 1000) t = (await refresh()) ?? t;
  const go = (tok: Tokens) =>
    fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers: { accept: "application/json", authorization: `Bearer ${tok.accessToken}`, ...(init.body ? { "content-type": "application/json" } : {}), ...(init.headers ?? {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  let res: Response;
  try {
    res = await go(t);
    if (res.status === 401) {
      const n = await refresh();
      if (!n) throw new ApiError("Please sign in again.", 401);
      res = await go(n);
    }
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("No connection. Check your internet and try again.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  return data;
}

export async function signOut(pushToken: string | null) {
  const t = auth.tokens;
  if (t) {
    await fetch(`${API_URL}/api/v1/agent/session`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${t.accessToken}`, ...(pushToken ? { "x-push-token": pushToken } : {}) },
    }).catch(() => {});
  }
  await save(null);
}

// ─── Leads ────────────────────────────────────────────────────────────────

export type Scope = "agent" | "team" | "admin";
export type Deadline = { kind: "replied" } | { kind: "due"; hoursLeft: number } | { kind: "late"; hoursLate: number } | { kind: "none" };
export type LeadCard = {
  id: string; name: string | null; email: string | null; mobile: string | null; contactHidden: boolean; channel: string; stage: string;
  createdAt: string; lastActivityAt: string; listingTitle: string | null; responsible: string; rating: number | null; complaintOpen: boolean;
  deadline: Deadline; permission: { ok: boolean; label: string };
};
export type LeadList = { scope: Scope; scopes: Scope[]; total: number; stages: { id: string; label: string; count: number }[]; spam: number; leads: LeadCard[] };
export type Lead = LeadCard & {
  channelLabel: string; message: string | null; firstReplyAt: string | null; listingSlug: string | null; responsibleId: string;
  canAssign: boolean; assignable: { id: string; name: string }[]; stages: { id: string; label: string }[];
  history: { id: string; at: string; text: string; by: string }[];
};
export type Me = { email: string; name: string; agent: { id: string; verified: boolean; license: string | null; agency: string | null } | null; scopes: Scope[] };

export const me = () => agentCall<Me>("/api/v1/agent/me");
export const leads = (o: { scope?: Scope; stage?: string; q?: string }) => {
  const q = new URLSearchParams();
  if (o.scope) q.set("scope", o.scope);
  if (o.stage) q.set("stage", o.stage);
  if (o.q) q.set("q", o.q);
  return agentCall<LeadList>(`/api/v1/agent/leads?${q}`);
};
export const lead = (id: string) => agentCall<{ lead: Lead }>(`/api/v1/agent/leads/${encodeURIComponent(id)}`).then((r) => r.lead);
export const act = (id: string, body: Record<string, string>) =>
  agentCall<{ lead: Lead }>(`/api/v1/agent/leads/${encodeURIComponent(id)}`, { method: "POST", body }).then((r) => r.lead);
