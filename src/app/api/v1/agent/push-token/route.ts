import { appViewer, json, refuse } from "@/lib/server/app-auth";
import { forgetPushToken, isPushToken, registerPushToken } from "@/lib/server/push";

/** POST { token, platform } registers this phone for new-lead alerts; DELETE { token } stops them. */
export async function POST(req: Request) {
  const a = await appViewer(req);
  if ("response" in a) return a.response;
  if (!a.session.agent) return refuse(403, "Alerts are for agents with listings.");
  const body = (await req.json().catch(() => null)) as { token?: unknown; platform?: unknown } | null;
  if (!isPushToken(body?.token) || (body?.platform !== "ios" && body?.platform !== "android")) return refuse(400, "Invalid push token.");
  await registerPushToken(a.session.agent.id, body.token, body.platform);
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  const a = await appViewer(req);
  if ("response" in a) return a.response;
  const body = (await req.json().catch(() => null)) as { token?: unknown } | null;
  if (a.session.agent && isPushToken(body?.token)) await forgetPushToken(a.session.agent.id, body.token);
  return json({ ok: true });
}
