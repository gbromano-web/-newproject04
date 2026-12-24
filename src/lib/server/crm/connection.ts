import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { CountryCode } from "@/lib/markets";
import { db } from "../db";
import { log } from "../request";
import { CrmError, crmClient } from "./client";

/**
 * An agent's connection to the CRM. The agent presses Connect here, confirms in
 * the CRM, and comes back with a one-time code that this server exchanges for a
 * key. Nobody copies a key, and none passes through the browser. The CRM's
 * address is a setting of the site, so it cannot be made to call other servers.
 *
 * A connection covers the agent who made it and, for a broker, the salespersons
 * they supervise. Nobody else's listings or inquiries are touched.
 */

export type Connection = {
  id: string;
  agentId: string;
  keyEncrypted: string;
  cursor: string | null;
  lastSyncAt: Date | null;
  lastError: string | null;
  fullStartedAt: Date | null;
  fullSyncAt: Date | null;
  planName: string | null;
  listingLimit: number | null;
  overLimitSince: Date | null;
};

const address = () => (process.env.CRM_ADDRESS ?? "").replace(/\/$/, "");

function secret(): Buffer | null {
  const key = Buffer.from(process.env.CRM_KEY_SECRET ?? "", "base64");
  return key.length === 32 ? key : null;
}

/** Off until all four settings are there (docs/PLAYBOOK.md 3.25). */
export const crmEnabled = () => Boolean(address() && process.env.CRM_PHOTO_PREFIX && secret() && process.env.CRM_PORTAL_SECRET && db());

/** The site and the CRM are sold as one plan, paid in the CRM. Until this is on, the site keeps its own plans. */
export const onePriceList = () => process.env.ONE_PRICE_LIST === "1" && crmEnabled();

/** The CRM itself, for links. */
export const crmApp = () => new URL(address()).origin;

/** AES-256-GCM. The connection's id is part of the check, so a stored key cannot be moved to another row. */
function encrypt(key: string, id: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret()!, iv).setAAD(Buffer.from(id));
  const data = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

function decrypt(value: string, id: string): string {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", secret()!, raw.subarray(0, 12)).setAAD(Buffer.from(id)).setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

export const clientFor = (c: Pick<Connection, "id" | "keyEncrypted">) => crmClient(address(), decrypt(c.keyEncrypted, c.id));

/** What a person can do about a failed call. */
export function crmProblem(e: unknown): string {
  if (e instanceof CrmError) {
    if (e.status === 401) return "The CRM no longer accepts this key. Connect again below.";
    if (e.status === 402) return "Your CRM plan does not include websites. Change it there under Plan and billing.";
    if (!e.isTemporary) return "The CRM refused the request.";
  }
  return "The CRM could not be reached. We keep trying.";
}

const COLUMNS = `id, "agentId", "keyEncrypted", cursor, "lastSyncAt", "lastError", "fullStartedAt", "fullSyncAt", "planName", "listingLimit", "overLimitSince"`;

export async function connectionOf(agentId: string): Promise<Connection | null> {
  const { rows } = await db()!.query<Connection>(`SELECT ${COLUMNS} FROM "CrmConnection" WHERE "agentId" = $1`, [agentId]);
  return rows[0] ?? null;
}

const hash = (value: string) => createHash("sha256").update(value).digest("base64url");

/** Where the agent confirms, and the secret that stays in a cookie here: only the browser that started can finish. */
export function startConnection(): { url: string; verifier: string } {
  const verifier = randomBytes(32).toString("base64url");
  return { url: `${crmApp()}/connect?challenge=${hash(verifier)}`, verifier };
}

/** Exchanges the code for a key. Connecting again replaces the key and reads everything anew. */
export async function finishConnection(agentId: string, country: CountryCode, code: string, verifier: string): Promise<{ id: string } | { problem: "late" | "down" }> {
  let key: string;
  try {
    const res = await fetch(`${address()}/connect`, {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.CRM_PORTAL_SECRET}`, "content-type": "application/json" },
      // The licence was checked here, and the CRM's price list depends on its country
      body: JSON.stringify({ code, verifier, country }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 400) return { problem: "late" };
    if (!res.ok) throw new Error(String(res.status));
    key = ((await res.json()) as { key: string }).key;
  } catch (e) {
    log("error", "crm.connect_failed", { agentId, error: e instanceof Error ? e.message : "unknown" });
    return { problem: "down" };
  }
  const id = (await connectionOf(agentId))?.id ?? `crm_${randomBytes(10).toString("hex")}`;
  await db()!.query(
    `INSERT INTO "CrmConnection" (id, "agentId", "keyEncrypted", "keyHash") VALUES ($1, $2, $3, $4)
     ON CONFLICT ("agentId") DO UPDATE SET "keyEncrypted" = EXCLUDED."keyEncrypted", "keyHash" = EXCLUDED."keyHash", cursor = NULL, "lastError" = NULL, "fullStartedAt" = NULL, "fullSyncAt" = NULL`,
    [id, agentId, encrypt(key, id), createHash("sha256").update(key).digest("hex")],
  );
  return { id };
}

/** Forgets the key. The listings stay on the site and can be edited here again. */
export async function disconnect(agentId: string): Promise<boolean> {
  const { rowCount } = await db()!.query(`DELETE FROM "CrmConnection" WHERE "agentId" = $1`, [agentId]);
  return (rowCount ?? 0) > 0;
}

/** One run at a time per connection. The lock ends by itself if a server stops halfway. */
export async function lock(id: string): Promise<Connection | null> {
  const { rows } = await db()!.query<Connection>(
    `UPDATE "CrmConnection" SET "lockedUntil" = now() + interval '2 minutes'
      WHERE id = $1 AND ("lockedUntil" IS NULL OR "lockedUntil" < now()) RETURNING ${COLUMNS}`,
    [id],
  );
  return rows[0] ?? null;
}

export async function unlock(id: string, error: string | null): Promise<void> {
  await db()!.query(
    `UPDATE "CrmConnection" SET "lockedUntil" = NULL, "lastError" = $2, "lastSyncAt" = CASE WHEN $2::text IS NULL THEN now() ELSE "lastSyncAt" END WHERE id = $1`,
    [id, error],
  );
}
