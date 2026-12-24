import "server-only";
import { db } from "../db";
import { log } from "../request";
import { CrmError } from "./client";
import { clientFor, crmEnabled, crmProblem } from "./connection";

/**
 * Sends inquiries to the CRM. The inquiry is always in "Lead" first, so a CRM
 * that is down loses nothing: it is sent again, waiting longer each time. The
 * CRM recognises the id, so sending twice makes no second lead.
 *
 * Chat and call taps stay on the site: they carry no name, email or number.
 */

const MAX_ATTEMPTS = 60; // about two weeks
const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Notes the inquiries that belong to a connection: the listing's own, else the agent's, else their broker's. */
async function enqueue(leadId: string | null) {
  await db()!.query(
    `INSERT INTO "CrmLeadDelivery" ("leadId", "connectionId")
     SELECT DISTINCT ON (ld.id) ld.id, c.id
       FROM "CrmConnection" c
       JOIN "Agent" a ON a.id = c."agentId" OR a."supervisingBrokerId" = c."agentId"
       JOIN "Lead" ld ON ld."agentId" = a.id
       LEFT JOIN "Property" p ON p.id = ld."propertyId"
      WHERE ($1::text IS NULL OR ld.id = $1) AND ld."createdAt" >= c."createdAt" AT TIME ZONE 'UTC'
        AND ld.channel IN ('INQUIRY', 'SAMPLE_COMPUTATION') AND ld.status <> 'SPAM' AND (ld.name IS NOT NULL OR ld.email IS NOT NULL OR ld.mobile IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM "CrmLeadDelivery" d WHERE d."leadId" = ld.id)
      ORDER BY ld.id, (p."crmConnectionId" = c.id) DESC NULLS LAST, (c."agentId" = ld."agentId") DESC
     ON CONFLICT DO NOTHING`,
    [leadId],
  );
}

type Waiting = {
  leadId: string; attempts: number; connectionId: string; keyEncrypted: string; channel: string; name: string | null; email: string | null; mobile: string | null;
  message: string | null; financingType: string | null; computation: Record<string, number> | null; consentAt: Date | null;
  agentEmail: string; crmListingId: string | null; title: string | null; slug: string | null; listingType: string | null;
};

/** The calculator's result in one line, for the agent to answer with an exact quote. */
function calculation(c: Record<string, number>): string {
  const n = (v: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(v);
  return `Asked for a sample computation: price ${n(c.price)}, ${c.downpaymentPercent}% down, ${c.termYears} years at ${c.rate}%, about ${n(c.monthly)} a month.`;
}

async function send(w: Waiting): Promise<boolean> {
  try {
    const notes = [
      w.message,
      w.computation ? calculation(w.computation) : null,
      // The CRM knows its own listings; others are named, so the agent can find them
      !w.crmListingId && w.slug ? `About: ${w.title} (${site()}/property/${w.slug})` : null,
    ].filter(Boolean);
    await clientFor({ id: w.connectionId, keyEncrypted: w.keyEncrypted }).sendLead({
      id: w.leadId,
      listingId: w.crmListingId ?? undefined,
      intent: w.listingType === "RENT" ? "rent" : "buy",
      agentEmail: w.agentEmail,
      name: w.name ?? undefined,
      email: w.email ?? undefined,
      phone: w.mobile ?? undefined,
      message: notes.join("\n\n") || undefined,
      financing: w.financingType === "PAGIBIG" ? "Pag-IBIG" : w.financingType === "BANK" ? "Bank" : undefined,
      channel: w.channel === "SAMPLE_COMPUTATION" ? "Sample computation" : "Inquiry",
      consentAt: w.consentAt?.toISOString(),
    });
    await db()!.query(`UPDATE "CrmLeadDelivery" SET "sentAt" = now(), "lastError" = NULL WHERE "leadId" = $1`, [w.leadId]);
    log("info", "crm.lead_sent", { leadId: w.leadId, attempts: w.attempts });
    return true;
  } catch (e) {
    // A refused key or plan can be repaired by the agent, so those are tried again. Bad content cannot
    const final = e instanceof CrmError && !e.isTemporary && ![401, 402].includes(e.status);
    await db()!.query(`UPDATE "CrmLeadDelivery" SET "lastError" = $2, attempts = CASE WHEN $3 THEN $4 ELSE attempts END WHERE "leadId" = $1`, [w.leadId, crmProblem(e), final, MAX_ATTEMPTS]);
    log(final ? "error" : "warn", "crm.lead_failed", { leadId: w.leadId, attempts: w.attempts, status: e instanceof CrmError ? e.status : undefined, final });
    return false;
  }
}

/** Sends what is due: one inquiry right after it arrives, or everything that waits (the scheduled run). Returns how many arrived. */
export async function sendLeads(leadId: string | null, deadline = Date.now() + 20_000): Promise<number> {
  if (!crmEnabled()) return 0;
  await enqueue(leadId);
  // Moving the next attempt first means that two runs never send the same inquiry at once
  const { rows } = await db()!.query<Waiting>(
    `WITH due AS (
       UPDATE "CrmLeadDelivery" SET attempts = attempts + 1, "nextAttemptAt" = now() + LEAST(power(2, LEAST(attempts, 10)) * interval '2 minutes', interval '6 hours')
        WHERE "leadId" IN (SELECT "leadId" FROM "CrmLeadDelivery"
                            WHERE "sentAt" IS NULL AND attempts < $2 AND "nextAttemptAt" <= now() AND ($1::text IS NULL OR "leadId" = $1)
                            ORDER BY "nextAttemptAt" LIMIT 20 FOR UPDATE SKIP LOCKED)
        RETURNING "leadId", "connectionId", attempts)
     SELECT due.*, c."keyEncrypted", ld.channel::text AS channel, ld.name, ld.email, ld.mobile, ld.message, ld."financingType"::text AS "financingType",
            ld.computation, ld."consentAt", u.email AS "agentEmail", p.title, p.slug, p."listingType"::text AS "listingType",
            CASE WHEN p."crmConnectionId" = due."connectionId" THEN p."crmListingId" END AS "crmListingId"
       FROM due
       JOIN "CrmConnection" c ON c.id = due."connectionId"
       JOIN "Lead" ld ON ld.id = due."leadId"
       JOIN "Agent" a ON a.id = ld."agentId"
       JOIN "User" u ON u.id = a."userId"
       LEFT JOIN "Property" p ON p.id = ld."propertyId"`,
    [leadId, MAX_ATTEMPTS],
  );
  let sent = 0;
  for (const w of rows) {
    if (Date.now() > deadline) break;
    if (await send(w)) sent++;
  }
  return sent;
}

export async function waitingLeads(connectionId: string): Promise<number> {
  const { rows } = await db()!.query<{ n: number }>(`SELECT count(*)::int AS n FROM "CrmLeadDelivery" WHERE "connectionId" = $1 AND "sentAt" IS NULL`, [connectionId]);
  return rows[0].n;
}
