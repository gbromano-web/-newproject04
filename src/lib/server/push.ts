import "server-only";
import { randomUUID } from "node:crypto";
import { CHANNEL_LABEL } from "@/lib/crm";
import { db } from "./db";
import { log } from "./request";

/**
 * Push alerts to the agent's phones through Expo's push service. A lock screen
 * is public, so alerts never contain the buyer's name, email, phone or message:
 * only the channel and the listing. EXPO_ACCESS_TOKEN (optional, Sensitive)
 * turns on Expo's "enhanced push security"; EXPO_PUSH_URL is for tests.
 */
const PUSH_URL = () => process.env.EXPO_PUSH_URL || "https://exp.host/--/api/v2/push/send";
const TOKEN = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,200}\]$/;
export const isPushToken = (t: unknown): t is string => typeof t === "string" && TOKEN.test(t);

export async function registerPushToken(agentId: string, token: string, platform: "ios" | "android") {
  // A phone moves to whoever signs in on it last
  await db()!.query(
    `INSERT INTO "DevicePushToken" (id, token, "agentId", platform) VALUES ($1, $2, $3, $4)
     ON CONFLICT (token) DO UPDATE SET "agentId" = EXCLUDED."agentId", platform = EXCLUDED.platform, "lastSeenAt" = now()`,
    [randomUUID(), token, agentId, platform],
  );
  // At most 10 phones per agent: the oldest drop off
  await db()!.query(
    `DELETE FROM "DevicePushToken" WHERE "agentId" = $1 AND id NOT IN
       (SELECT id FROM "DevicePushToken" WHERE "agentId" = $1 ORDER BY "lastSeenAt" DESC LIMIT 10)`,
    [agentId],
  );
}

export async function forgetPushToken(agentId: string, token: string) {
  await db()!.query(`DELETE FROM "DevicePushToken" WHERE token = $1 AND "agentId" = $2`, [token, agentId]);
}

/** Tells the responsible agent's phones about a new lead. Never throws. */
export async function notifyNewLead(leadId: string): Promise<void> {
  const pool = db();
  if (!pool) return;
  try {
    const { rows } = await pool.query<{ token: string; channel: string; title: string | null }>(
      `SELECT t.token, l.channel::text AS channel, p.title
         FROM "Lead" l
         JOIN "DevicePushToken" t ON t."agentId" = COALESCE(l."assignedAgentId", l."agentId")
         LEFT JOIN "Property" p ON p.id = l."propertyId"
        WHERE l.id = $1 AND l.status <> 'SPAM'`,
      [leadId],
    );
    if (!rows.length) return;
    const how = CHANNEL_LABEL[rows[0].channel] ?? "Lead";
    const messages = rows.map((r) => ({
      to: r.token,
      title: `New lead: ${how}`,
      body: r.title ? `About ${r.title}. Open to reply.` : "Open to reply.",
      data: { leadId, url: `/agent/leads/${leadId}` },
      sound: "default",
      priority: "high",
      channelId: "leads",
    }));
    const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json" };
    if (process.env.EXPO_ACCESS_TOKEN) headers.authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    const res = await fetch(PUSH_URL(), { method: "POST", headers, body: JSON.stringify(messages), signal: AbortSignal.timeout(5000) });
    const body = (await res.json().catch(() => ({}))) as { data?: { status: string; details?: { error?: string } }[] };
    // Phones where the app was removed: stop sending to them
    const gone = (body.data ?? []).flatMap((t, i) => (t.details?.error === "DeviceNotRegistered" ? [messages[i].to] : []));
    if (gone.length) await pool.query(`DELETE FROM "DevicePushToken" WHERE token = ANY($1::text[])`, [gone]);
    log(res.ok ? "info" : "warn", "push.sent", { leadId, devices: messages.length, removed: gone.length, status: res.status });
  } catch (e) {
    log("warn", "push.failed", { leadId, error: e instanceof Error ? e.name : "unknown" });
  }
}
