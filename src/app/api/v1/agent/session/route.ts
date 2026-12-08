import { appSession, bearer, json, refuse, signInWithPassword, signOutToken } from "@/lib/server/app-auth";
import { db } from "@/lib/server/db";
import { forgetPushToken, isPushToken } from "@/lib/server/push";

/** POST { email, password } → tokens for the app. DELETE (Bearer) → signs this phone out. */
export async function POST(req: Request) {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return refuse(415, "Send JSON.");
  const body = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  if (!body) return refuse(400, "Enter your email and password.");
  const r = await signInWithPassword(req, body.email, body.password);
  if ("error" in r) return refuse(r.status, r.error);
  return json(r.tokens);
}

export async function DELETE(req: Request) {
  const token = bearer(req);
  if (!token) return json({ ok: true });
  const session = await appSession(req);
  const push = req.headers.get("x-push-token");
  if (session?.agent && db() && isPushToken(push)) await forgetPushToken(session.agent.id, push);
  await signOutToken(token);
  return json({ ok: true });
}
