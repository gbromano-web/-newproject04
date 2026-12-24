import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { db } from "../db";
import { CrmError, crmClient } from "./client";

/**
 * An agent's connection to the CRM. The agent pastes the key that the CRM shows
 * under Settings > Websites. The CRM's address is a setting of the site, never
 * something an agent types, so the site cannot be made to call other servers.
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
};

const address = () => (process.env.CRM_ADDRESS ?? "").replace(/\/$/, "");

function secret(): Buffer | null {
  const key = Buffer.from(process.env.CRM_KEY_SECRET ?? "", "base64");
  return key.length === 32 ? key : null;
}

/** Off until all three settings are there (docs/PLAYBOOK.md 3.25). */
export const crmEnabled = () => Boolean(address() && process.env.CRM_PHOTO_PREFIX && secret() && db());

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
    if (e.status === 401) return "The CRM no longer accepts this key. Create a new one in the CRM under Settings, Websites, and connect again.";
    if (e.status === 402) return "Your CRM plan does not include websites. Change it in the CRM under Plan and billing.";
    if (!e.isTemporary) return "The CRM refused the request.";
  }
  return "The CRM could not be reached. We keep trying.";
}

const COLUMNS = `id, "agentId", "keyEncrypted", cursor, "lastSyncAt", "lastError", "fullStartedAt", "fullSyncAt"`;

export async function connectionOf(agentId: string): Promise<Connection | null> {
  const { rows } = await db()!.query<Connection>(`SELECT ${COLUMNS} FROM "CrmConnection" WHERE "agentId" = $1`, [agentId]);
  return rows[0] ?? null;
}

/** Tries the key first, so that a typo is noticed at once. Returns a message when it did not work. */
export async function connect(agentId: string, key: string): Promise<{ id: string } | { error: string }> {
  if (!/^crm_[\w-]{43}$/.test(key)) return { error: "That is not a key from the CRM. Copy the whole key, starting with crm_." };
  try {
    await crmClient(address(), key).listings(null, 1);
  } catch (e) {
    if (e instanceof CrmError && e.status === 401) return { error: "The CRM does not know this key. Copy it again, or create a new one there." };
    return { error: e instanceof CrmError && e.status === 402 ? crmProblem(e) : "The CRM could not be reached. Please try again in a minute." };
  }
  const id = `crm_${randomBytes(10).toString("hex")}`;
  const { rows } = await db()!.query<{ id: string }>(
    `INSERT INTO "CrmConnection" (id, "agentId", "keyEncrypted", "keyHash") VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id`,
    [id, agentId, encrypt(key, id), createHash("sha256").update(key).digest("hex")],
  );
  return rows[0] ? { id } : { error: "This account is already connected, or the key is in use by another account. Create a separate key in the CRM for each account." };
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
