import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { sessionFor, type Session } from "./agent-session";
import { viewerOf, type Viewer } from "./crm";
import { db } from "./db";
import { clearRateLimit, ipHash, log, rateLimit } from "./request";
import { authFetch, supabaseConfig } from "./supabase-config";

/**
 * Sign-in for the mobile app. The app holds a Supabase access token (1 hour) and
 * refresh token in the phone's secure storage and sends `Authorization: Bearer`.
 * No cookies are involved, so these endpoints can't be used cross-site. Every
 * token is checked with the Supabase Auth server on each request, as the website does.
 *
 * Sign-in shares the website's attempt counters (signin:ip, signin:email), so
 * guessing can't be spread across the site and the app.
 */
const WINDOW_MS = 15 * 60_000;
const TOO_MANY = "Too many attempts. Please wait 15 minutes and try again.";
const UNAVAILABLE = "Sign-in is temporarily unavailable. Please try again in a few minutes.";
const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const emailKey = (e: string) => createHash("sha256").update(e).digest("hex").slice(0, 24);

/** A Supabase client that keeps nothing between requests. */
function stateless() {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.key, { global: { fetch: authFetch }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export const NO_STORE = { "cache-control": "no-store", pragma: "no-cache" };
export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
export const refuse = (status: number, error: string) => json({ error }, status);

export type Tokens = { accessToken: string; refreshToken: string; expiresAt: number };

export async function signInWithPassword(req: Request, emailRaw: unknown, passwordRaw: unknown): Promise<{ tokens: Tokens } | { error: string; status: number }> {
  const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase().slice(0, 254) : "";
  const password = typeof passwordRaw === "string" ? passwordRaw.slice(0, 200) : "";
  if (!EMAIL.test(email) || !password.trim()) return { error: "Enter your email and password.", status: 400 };
  const ip = ipHash(req);
  const emailCounter = `signin:email:${emailKey(email)}`;
  const byVisitor = await rateLimit(`signin:ip:${ip}`, 30, WINDOW_MS);
  const byEmail = await rateLimit(emailCounter, 10, WINDOW_MS);
  if (!byVisitor.ok || !byEmail.ok) {
    log("warn", "agent.signin_rate_limited", { ipHash: ip, scope: byVisitor.ok ? "email" : "visitor", via: "app" });
    return { error: TOO_MANY, status: 429 };
  }
  const sb = stateless();
  if (!sb) return { error: UNAVAILABLE, status: 503 };
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    if (error && (error.name === "AuthRetryableFetchError" || !error.status || error.status >= 500)) {
      log("error", "agent.signin_unavailable", { ipHash: ip, status: error.status ?? null, code: error.code ?? null, via: "app" });
      return { error: UNAVAILABLE, status: 503 };
    }
    if (error?.status === 429) return { error: TOO_MANY, status: 429 };
    if (error?.code === "email_not_confirmed") return { error: "Confirm your email first: open the link we sent when you signed up.", status: 403 };
    log("info", "agent.signin_failed", { ipHash: ip, code: error?.code ?? null, via: "app" });
    return { error: "That email and password do not match.", status: 401 };
  }
  await clearRateLimit(emailCounter);
  log("info", "agent.signin", { ipHash: ip, via: "app" });
  const s = data.session;
  return { tokens: { accessToken: s.access_token, refreshToken: s.refresh_token, expiresAt: s.expires_at ?? Math.floor(Date.now() / 1000) + 3600 } };
}

export async function refreshTokens(refreshToken: unknown): Promise<Tokens | null> {
  if (typeof refreshToken !== "string" || refreshToken.length > 512 || !refreshToken) return null;
  const sb = stateless();
  if (!sb) return null;
  const { data, error } = await sb.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return null;
  const s = data.session;
  return { accessToken: s.access_token, refreshToken: s.refresh_token, expiresAt: s.expires_at ?? Math.floor(Date.now() / 1000) + 3600 };
}

export const bearer = (req: Request) => {
  const h = req.headers.get("authorization") ?? "";
  return /^Bearer [A-Za-z0-9._-]{20,4096}$/.test(h) ? h.slice(7) : null;
};

/** Ends this phone's session on the Auth server (other devices stay signed in). */
export async function signOutToken(token: string) {
  const cfg = supabaseConfig();
  if (!cfg) return;
  await authFetch(`${cfg.url}/auth/v1/logout?scope=local`, { method: "POST", headers: { apikey: cfg.key, authorization: `Bearer ${token}` } }).catch(() => {});
}

/** The signed-in agent behind an app request, checked with the Auth server. */
export async function appSession(req: Request): Promise<Session | null> {
  const token = bearer(req);
  if (!token || !db()) return null;
  const sb = stateless();
  if (!sb) return null;
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return null;
  return sessionFor(data.user);
}

/** Session + CRM viewer, or the response to send instead. */
export async function appViewer(req: Request): Promise<{ session: Session; viewer: Viewer } | { response: Response }> {
  const ip = ipHash(req);
  const r = await rateLimit(`api:agent:${ip}`, 240, 60_000);
  if (!r.ok) return { response: refuse(429, "Too many requests. Please wait a minute.") };
  const session = await appSession(req);
  if (!session) return { response: refuse(401, "Please sign in again.") };
  const viewer = await viewerOf(session);
  if (!viewer) return { response: refuse(403, "This account doesn't have an agent profile yet. Your application is being reviewed.") };
  return { session, viewer };
}
