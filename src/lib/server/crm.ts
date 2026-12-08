import "server-only";
import { randomUUID } from "node:crypto";
import { REPLIED_STAGES, RATABLE_STAGES, maskEmail, maskPhone, stageOf, type StageId } from "@/lib/crm";
import type { Session } from "./agent-session";
import { isAdminEmail } from "./admin";
import { db } from "./db";

/**
 * Leads CRM data access. Every function takes the viewer worked out from the
 * verified session (viewerOf); lead ids from the browser are always checked
 * against what that viewer may see.
 *
 * Who sees what (the "Viewing as" switch):
 *   agent  leads they are responsible for (assigned to them, or on their listing and not reassigned)
 *   team   a broker's team: their salespersons (supervisingBrokerId) and, on a paid Brokerage
 *          plan, the agents in their agency. Contacts of other agents' leads are hidden until
 *          revealed, and each reveal is recorded
 *   admin  everyone in ADMIN_EMAILS: all leads, contacts hidden until revealed (recorded)
 */

/** After "Show contact details", the viewer sees them in full this long. */
export const REVEAL_MINUTES = 10;

export type Scope = "agent" | "team" | "admin";
export type Viewer = {
  userId: string;
  email: string;
  agentId: string | null;
  name: string;
  isAdmin: boolean;
  team: string[]; // agent ids, including the viewer's own
  scopes: Scope[];
};

export async function viewerOf(session: Session): Promise<Viewer | null> {
  const isAdmin = isAdminEmail(session.email);
  const agentId = session.agent?.id ?? null;
  if (!agentId && !isAdmin) return null;
  let team: string[] = agentId ? [agentId] : [];
  if (agentId) {
    const { rows } = await db()!.query<{ id: string }>(
      `SELECT t.id FROM "Agent" t, "Agent" me
        WHERE me.id = $1 AND t.verification = 'VERIFIED'
          AND (t.id = me.id OR t."supervisingBrokerId" = me.id
               OR (me."agencyId" IS NOT NULL AND t."agencyId" = me."agencyId"
                   AND me.plan = 'BROKER' AND me."subscriptionStatus" IN ('active', 'trialing', 'past_due')))`,
      [agentId],
    );
    team = [...new Set([agentId, ...rows.map((r) => r.id)])];
  }
  const scopes: Scope[] = [];
  if (agentId) scopes.push("agent");
  if (team.length > 1) scopes.push("team");
  if (isAdmin) scopes.push("admin");
  return { userId: session.userId, email: session.email, agentId, name: session.agent?.displayName ?? session.email, isAdmin, team, scopes };
}

export const actorOf = (v: Viewer) => v.agentId ?? `admin:${v.email}`;

/** SQL condition (and its parameter) for the leads a scope covers. */
function scopeFilter(v: Viewer, scope: Scope, param: number): { sql: string; value: unknown } {
  if (scope === "admin" && v.isAdmin) return { sql: `$${param}::text IS NULL`, value: null }; // every lead (the parameter keeps numbering simple)
  if (scope === "team" && v.scopes.includes("team")) return { sql: `COALESCE(l."assignedAgentId", l."agentId") = ANY($${param}::text[])`, value: v.team };
  return { sql: `COALESCE(l."assignedAgentId", l."agentId") = $${param}`, value: v.agentId ?? "" };
}

/** Status values a stage filter matches (old rows used two retired stages). */
const statusesFor = (stage: StageId) =>
  stage === "MEETING" ? ["MEETING", "SITE_VIEWING_SCHEDULED"] : stage === "OFFER" ? ["OFFER", "RESERVED"] : [stage];

export type LeadRow = {
  id: string;
  name: string | null;
  email: string | null;
  mobile: string | null;
  contactHidden: boolean;
  channel: string;
  status: string;
  createdAt: Date;
  firstReplyAt: Date | null;
  consentAt: Date | null;
  lastActivityAt: Date;
  rating: number | null;
  complaintOpen: boolean;
  listingTitle: string | null;
  listingSlug: string | null;
  responsibleId: string;
  responsibleName: string;
  ownerAgentId: string;
};

const SELECT = `
  SELECT l.id, l.name, l.email, l.mobile, l.channel::text AS channel, l.status::text AS status, l."createdAt", l."firstReplyAt",
         l."consentAt", l."lastActivityAt", l.rating, (l."complaintAt" IS NOT NULL AND l."complaintResolvedAt" IS NULL) AS "complaintOpen",
         p.title AS "listingTitle", p.slug AS "listingSlug",
         COALESCE(l."assignedAgentId", l."agentId") AS "responsibleId", r."displayName" AS "responsibleName", l."agentId" AS "ownerAgentId"
    FROM "Lead" l
    LEFT JOIN "Property" p ON p.id = l."propertyId"
    JOIN "Agent" r ON r.id = COALESCE(l."assignedAgentId", l."agentId")`;

/** Contacts are shown in full only on the viewer's own leads. */
function present(v: Viewer, r: Omit<LeadRow, "contactHidden">): LeadRow {
  const own = !!v.agentId && (r.responsibleId === v.agentId || r.ownerAgentId === v.agentId);
  return own ? { ...r, contactHidden: false } : { ...r, email: maskEmail(r.email), mobile: maskPhone(r.mobile), contactHidden: true };
}

export async function listLeads(v: Viewer, o: { scope: Scope; stage?: StageId; q?: string; sort?: "activity" | "created" }) {
  const scope = scopeFilter(v, o.scope, 1);
  const params: unknown[] = [scope.value];
  const where = [scope.sql];
  if (o.q) {
    params.push(`%${o.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const p = `$${params.length}`;
    where.push(`(l.name ILIKE ${p} OR l.email ILIKE ${p} OR l.mobile ILIKE ${p} OR p.title ILIKE ${p} OR r."displayName" ILIKE ${p})`);
  }
  const base = where.join(" AND ");
  const countsQ = db()!.query<{ status: string; n: number }>(
    `SELECT l.status::text AS status, count(*)::int AS n FROM "Lead" l LEFT JOIN "Property" p ON p.id = l."propertyId"
       JOIN "Agent" r ON r.id = COALESCE(l."assignedAgentId", l."agentId") WHERE ${base} GROUP BY 1`,
    params,
  );
  const listParams = [...params];
  let listWhere = base;
  if (o.stage) {
    listParams.push(statusesFor(o.stage));
    listWhere += ` AND l.status::text = ANY($${listParams.length}::text[])`;
  }
  const order = o.sort === "created" ? `l."createdAt" DESC` : `l."lastActivityAt" DESC`;
  const [counts, rows] = await Promise.all([
    countsQ,
    db()!.query(`${SELECT} WHERE ${listWhere} ORDER BY ${order}, l.id LIMIT 500`, listParams),
  ]);
  const byStage: Record<string, number> = {};
  let total = 0;
  for (const c of counts.rows) {
    const s = stageOf(c.status);
    byStage[s] = (byStage[s] ?? 0) + c.n;
    total += c.n;
  }
  return { rows: rows.rows.map((r) => present(v, r)), byStage, total };
}

export type LeadEventRow = { id: string; type: string; data: Record<string, unknown> | null; actor: string | null; actorName: string | null; createdAt: Date; freshReveal?: boolean };
export type LeadDetail = LeadRow & {
  message: string | null;
  computation: Record<string, unknown> | null;
  ratedAt: Date | null;
  complaintAt: Date | null;
  complaintNote: string | null;
  complaintResolvedAt: Date | null;
  complaintResolution: string | null;
  events: LeadEventRow[];
  /** What this viewer may do with it */
  canAssign: boolean;
  assignable: { id: string; name: string }[];
};

/** A lead the viewer may see, or null. Admins and team leads see others' leads; agents only their own. */
async function accessible(v: Viewer, id: string) {
  const { rows } = await db()!.query(
    `${SELECT.replace("l.rating,", `l.rating, l.message, l.computation, l."ratedAt", l."complaintAt", l."complaintNote", l."complaintResolvedAt", l."complaintResolution",`)}
      WHERE l.id = $1`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  const own = !!v.agentId && (r.responsibleId === v.agentId || r.ownerAgentId === v.agentId);
  const team = v.scopes.includes("team") && v.team.includes(r.responsibleId);
  if (!own && !team && !v.isAdmin) return null;
  return { row: r, own, manage: own || team || v.isAdmin, assign: v.isAdmin || team };
}

export async function getLead(v: Viewer, id: string): Promise<LeadDetail | null> {
  const a = await accessible(v, id);
  if (!a) return null;
  const pool = db()!;
  const [events, agents] = await Promise.all([
    pool.query<LeadEventRow>(
      `SELECT e.id, e.type, e.data, e.actor, ag."displayName" AS "actorName", e."createdAt",
              (e.type = 'contact_revealed' AND e.actor = $2 AND e."createdAt" > now() - make_interval(mins => $3)) AS "freshReveal"
         FROM "LeadEvent" e LEFT JOIN "Agent" ag ON ag.id = e.actor
        WHERE e."leadId" = $1 ORDER BY e."createdAt" DESC, e.id DESC LIMIT 200`,
      [id, actorOf(v), REVEAL_MINUTES],
    ),
    a.assign
      ? pool.query<{ id: string; name: string }>(
          v.isAdmin
            ? `SELECT id, "displayName" AS name FROM "Agent" WHERE verification = 'VERIFIED' ORDER BY "displayName" LIMIT 500`
            : `SELECT id, "displayName" AS name FROM "Agent" WHERE id = ANY($1::text[]) ORDER BY "displayName"`,
          v.isAdmin ? [] : [v.team],
        )
      : Promise.resolve({ rows: [] as { id: string; name: string }[] }),
  ]);
  let base = present(v, a.row);
  // Revealed by this viewer in the last 10 minutes: shown in full (the reveal is already recorded)
  if (base.contactHidden && events.rows.some((e) => e.freshReveal)) {
    base = { ...base, email: a.row.email, mobile: a.row.mobile, contactHidden: false };
  }
  return { ...a.row, ...base, events: events.rows, canAssign: a.assign, assignable: agents.rows };
}

// ─── Changes ──────────────────────────────────────────────────────────────

export class CrmError extends Error {}

async function event(leadId: string, v: Viewer, type: string, data: Record<string, unknown> | null) {
  await db()!.query(`INSERT INTO "LeadEvent" (id, "leadId", type, data, actor, "createdAt") VALUES ($1, $2, $3, $4, $5, now())`, [
    randomUUID(), leadId, type, data, actorOf(v),
  ]);
}

async function audit(v: Viewer, action: string, entityId: string, after: Record<string, unknown>) {
  await db()!.query(
    `INSERT INTO "AuditLog" (id, "actorUserId", action, "entityType", "entityId", after, "createdAt") VALUES (gen_random_uuid()::text, $1, $2, 'Lead', $3, $4, now())`,
    [v.userId, action, entityId, { ...after, by: actorOf(v) }],
  );
}

async function managed(v: Viewer, id: string) {
  const a = await accessible(v, id);
  if (!a || !a.manage) throw new CrmError("That lead could not be found.");
  return a;
}

export async function changeStage(v: Viewer, id: string, to: StageId) {
  const a = await managed(v, id);
  const from = stageOf(a.row.status);
  if (from === to) return;
  const replied = REPLIED_STAGES.includes(to);
  await db()!.query(
    `UPDATE "Lead" SET status = $2::"LeadStatus", "lastActivityAt" = now(), "updatedAt" = now(),
            "firstReplyAt" = CASE WHEN $3 THEN COALESCE("firstReplyAt", now()) ELSE "firstReplyAt" END
      WHERE id = $1`,
    [id, to, replied],
  );
  await event(id, v, "stage_changed", { from, to });
  if (replied && !a.row.firstReplyAt) await event(id, v, "replied", { via: "stage" });
}

export async function markReplied(v: Viewer, id: string) {
  const a = await managed(v, id);
  if (a.row.firstReplyAt) return;
  await db()!.query(`UPDATE "Lead" SET "firstReplyAt" = now(), "lastActivityAt" = now(), "updatedAt" = now() WHERE id = $1`, [id]);
  await event(id, v, "replied", { via: "button" });
}

export async function assign(v: Viewer, id: string, agentId: string) {
  const a = await managed(v, id);
  if (!a.assign) throw new CrmError("Only a team lead or admin can reassign leads.");
  const allowed = v.isAdmin
    ? (await db()!.query(`SELECT 1 FROM "Agent" WHERE id = $1 AND verification = 'VERIFIED'`, [agentId])).rows.length > 0
    : v.team.includes(agentId);
  if (!allowed) throw new CrmError("You can only assign leads to agents in your team.");
  if (a.row.responsibleId === agentId) return;
  await db()!.query(
    `UPDATE "Lead" SET "assignedAgentId" = $2, "lastActivityAt" = now(), "updatedAt" = now(),
            status = CASE WHEN status = 'NEW' THEN 'ASSIGNED'::"LeadStatus" ELSE status END
      WHERE id = $1`,
    [id, agentId],
  );
  await event(id, v, "assigned", { from: a.row.responsibleId, to: agentId });
}

export async function addNote(v: Viewer, id: string, text: string) {
  await managed(v, id);
  await db()!.query(`UPDATE "Lead" SET "lastActivityAt" = now(), "updatedAt" = now() WHERE id = $1`, [id]);
  await event(id, v, "note", { text });
}

export async function rate(v: Viewer, id: string, rating: number) {
  const a = await managed(v, id);
  if (!RATABLE_STAGES.includes(stageOf(a.row.status))) throw new CrmError("Rate the lead once the briefing is done.");
  await db()!.query(`UPDATE "Lead" SET rating = $2, "ratedAt" = now(), "lastActivityAt" = now(), "updatedAt" = now() WHERE id = $1`, [id, rating]);
  await event(id, v, "rated", { rating });
}

export async function openComplaint(v: Viewer, id: string, note: string) {
  const a = await managed(v, id);
  if (a.row.complaintAt && !a.row.complaintResolvedAt) throw new CrmError("A complaint is already open on this lead.");
  await db()!.query(
    `UPDATE "Lead" SET "complaintAt" = now(), "complaintNote" = $2, "complaintResolvedAt" = NULL, "complaintResolution" = NULL,
            "lastActivityAt" = now(), "updatedAt" = now() WHERE id = $1`,
    [id, note],
  );
  await event(id, v, "complaint_opened", { note });
  await audit(v, "lead.complaint_opened", id, {});
}

export async function resolveComplaint(v: Viewer, id: string, resolution: string) {
  const a = await managed(v, id);
  if (!a.row.complaintAt || a.row.complaintResolvedAt) throw new CrmError("There is no open complaint on this lead.");
  await db()!.query(
    `UPDATE "Lead" SET "complaintResolvedAt" = now(), "complaintResolution" = $2, "lastActivityAt" = now(), "updatedAt" = now() WHERE id = $1`,
    [id, resolution],
  );
  await event(id, v, "complaint_resolved", { resolution });
  await audit(v, "lead.complaint_resolved", id, {});
}

/** A team lead or admin looks at someone else's buyer's details: allowed, and recorded. */
export async function revealContact(v: Viewer, id: string): Promise<{ email: string | null; mobile: string | null }> {
  const a = await managed(v, id);
  if (!a.own) {
    await event(id, v, "contact_revealed", null);
    await audit(v, "lead.contact_revealed", id, {});
  }
  return { email: a.row.email, mobile: a.row.mobile };
}

/** CSV of the leads in a team or admin scope, with each lead's change history. Recorded. */
export async function exportCsv(v: Viewer, scope: Scope): Promise<string> {
  if (!(scope === "admin" && v.isAdmin) && !(scope === "team" && v.scopes.includes("team"))) throw new CrmError("Export is for team leads and admins.");
  const f = scopeFilter(v, scope, 1);
  const history = `(SELECT string_agg(to_char(e."createdAt", 'YYYY-MM-DD HH24:MI') || ' ' || e.type ||
                       COALESCE(' ' || (e.data->>'from') || '>' || (e.data->>'to'), ''), '; ' ORDER BY e."createdAt")
                     FROM "LeadEvent" e WHERE e."leadId" = l.id) AS history,`;
  const { rows } = await db()!.query(
    `${SELECT.replace("l.rating,", `l.rating, l.message, ${history}`)}
      WHERE ${f.sql} ORDER BY l."createdAt" DESC LIMIT 10000`,
    [f.value],
  );
  const cell = (x: unknown) => {
    const s = x === null || x === undefined ? "" : x instanceof Date ? x.toISOString() : String(x);
    // Formula injection: a cell starting with = + - @ is opened as text
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const head = ["id", "created", "stage", "channel", "name", "email", "mobile", "message", "listing", "responsible", "consent_at", "first_reply_at", "rating", "history"];
  const lines = rows.map((r) =>
    [r.id, r.createdAt, stageOf(r.status), r.channel, r.name, r.email, r.mobile, r.message, r.listingTitle, r.responsibleName, r.consentAt, r.firstReplyAt, r.rating, r.history]
      .map(cell).join(","),
  );
  await audit(v, "lead.exported", "*", { scope, rows: rows.length });
  return [head.join(","), ...lines].join("\r\n");
}

// ─── Customer data requests (admin) ───────────────────────────────────────

export const DATA_REQUEST_DAYS = 15;
export type DataRequestRow = { id: string; kind: string; email: string; note: string | null; status: string; receivedAt: Date; dueAt: Date; closedAt: Date | null; resolution: string | null; leads: number; overdue: boolean };

export async function dataRequests(): Promise<DataRequestRow[]> {
  const { rows } = await db()!.query<DataRequestRow>(
    `SELECT d.*, (d.status = 'OPEN' AND d."dueAt" < now()) AS overdue, (SELECT count(*)::int FROM "Lead" l WHERE lower(l.email) = lower(d.email)) AS leads
       FROM "DataRequest" d ORDER BY (d.status = 'OPEN') DESC, d."dueAt" LIMIT 500`,
  );
  return rows;
}

export async function openDataRequests(): Promise<number> {
  const { rows } = await db()!.query<{ n: number }>(`SELECT count(*)::int AS n FROM "DataRequest" WHERE status = 'OPEN'`);
  return rows[0].n;
}

export async function createDataRequest(v: Viewer, kind: string, email: string, note: string | null) {
  if (!v.isAdmin) throw new CrmError("Admins only.");
  const id = randomUUID();
  await db()!.query(
    `INSERT INTO "DataRequest" (id, kind, email, note, "dueAt") VALUES ($1, $2, lower($3), $4, now() + make_interval(days => $5))`,
    [id, kind, email, note, DATA_REQUEST_DAYS],
  );
  await db()!.query(
    `INSERT INTO "AuditLog" (id, "actorUserId", action, "entityType", "entityId", after, "createdAt") VALUES (gen_random_uuid()::text, $1, 'data_request.received', 'DataRequest', $2, $3, now())`,
    [v.userId, id, { kind, by: actorOf(v) }],
  );
}

/** Erases a buyer's details from every lead with that email (the lead and its counts stay). */
export async function eraseLeadsFor(v: Viewer, requestId: string): Promise<number> {
  if (!v.isAdmin) throw new CrmError("Admins only.");
  const { rows } = await db()!.query<{ email: string }>(`SELECT email FROM "DataRequest" WHERE id = $1 AND status = 'OPEN'`, [requestId]);
  if (!rows[0]) throw new CrmError("That request is closed or doesn't exist.");
  const r = await db()!.query(
    `UPDATE "Lead" SET name = NULL, email = NULL, mobile = NULL, message = NULL, computation = NULL, "grossMonthlyIncome" = NULL, "userAgent" = NULL,
            "updatedAt" = now() WHERE lower(email) = $1`,
    [rows[0].email],
  );
  await closeDataRequest(v, requestId, "DONE", `Erased the person's details from ${r.rowCount ?? 0} lead(s).`);
  return r.rowCount ?? 0;
}

export async function closeDataRequest(v: Viewer, id: string, status: "DONE" | "REFUSED", resolution: string) {
  if (!v.isAdmin) throw new CrmError("Admins only.");
  const r = await db()!.query(
    `UPDATE "DataRequest" SET status = $2, resolution = $3, "closedAt" = now(), "closedBy" = $4 WHERE id = $1 AND status = 'OPEN'`,
    [id, status, resolution, actorOf(v)],
  );
  if (!r.rowCount) throw new CrmError("That request is closed or doesn't exist.");
  await db()!.query(
    `INSERT INTO "AuditLog" (id, "actorUserId", action, "entityType", "entityId", after, "createdAt") VALUES (gen_random_uuid()::text, $1, 'data_request.closed', 'DataRequest', $2, $3, now())`,
    [v.userId, id, { status, by: actorOf(v) }],
  );
}
