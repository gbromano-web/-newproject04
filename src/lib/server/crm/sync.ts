import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { MARKETS, type CountryCode } from "@/lib/markets";
import { db } from "../db";
import {
  type Actor, type AgentStatus, ListingError, MAX_PHOTOS, countryOfLicence, createListing, setStatus, updateListing, validate,
} from "../listing-editor";
import { OVER_LIMIT_GRACE_DAYS, effectivePlan } from "../billing";
import { log } from "../request";
import { CrmError, type CrmListing, type PublicListing } from "./client";
import { type Connection, clientFor, crmProblem, lock, unlock } from "./connection";
import { type Place, extraTerms, findPlace, position, toValues } from "./mapping";

/**
 * Brings listings from the CRM to the site. They pass the same checks as the
 * site's own form (validate(), the plan limit, the photo rule, and the database's
 * licence and permit rules), and the result is reported back, so agents read
 * in the CRM why a listing is not on the site.
 */

const FULL_READ_HOURS = 20;
const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

type Covered = { id: string; userId: string; email: string; licenseType: string; verification: string };
type Row = { id: string; slug: string; status: string; agentId: string; crmHash: string | null };
type Outcome = { state: "in_review" | "live" | "rejected" | "removed"; url?: string; message?: string };
export type SyncResult = { read: number; changed: boolean; error: string | null };

class Refused extends Error {}

/** The agent of the connection first, then the salespersons they supervise. */
async function coveredAgents(agentId: string): Promise<Covered[]> {
  const { rows } = await db()!.query<Covered>(
    `SELECT a.id, a."userId", lower(u.email) AS email, a."licenseType"::text AS "licenseType", a.verification::text AS verification
       FROM "Agent" a JOIN "User" u ON u.id = a."userId"
      WHERE a.id = $1 OR a."supervisingBrokerId" = $1
      ORDER BY (a.id = $1) DESC`,
    [agentId],
  );
  return rows;
}

async function placesIn(country: CountryCode): Promise<Place[]> {
  const { rows } = await db()!.query<Place>(
    `SELECT id, name, "displayName", aliases, "ancestorIds", level::text AS level, lat, lng
       FROM "Location" WHERE country = $1::"Country" AND lat IS NOT NULL AND lng IS NOT NULL`,
    [country],
  );
  return rows;
}

/** Also finds a listing from before a disconnect, so that connecting again does not copy it. */
async function findRow(connection: Connection, listingId: string, agentIds: string[]): Promise<Row | null> {
  const { rows } = await db()!.query<Row>(
    `UPDATE "Property" SET "crmConnectionId" = $1, "crmSeenAt" = now()
      WHERE id = (SELECT id FROM "Property"
                   WHERE "crmListingId" = $2 AND ("crmConnectionId" = $1 OR ("crmConnectionId" IS NULL AND "agentId" = ANY ($3)))
                   ORDER BY "crmConnectionId" NULLS LAST LIMIT 1)
      RETURNING id, slug, status::text AS status, "agentId", "crmHash"`,
    [connection.id, listingId, agentIds],
  );
  return rows[0] ?? null;
}

async function savePhotos(propertyId: string, l: PublicListing) {
  const prefix = process.env.CRM_PHOTO_PREFIX!;
  // Only the CRM's own storage: a listing must not make the site show pictures from anywhere else
  const photos = l.photos.filter((p) => p.url.startsWith(prefix) && !p.url.includes("..")).slice(0, MAX_PHOTOS);
  const client = await db()!.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM "PropertyMedia" WHERE "propertyId" = $1 AND kind IN ('PHOTO', 'FLOOR_PLAN')`, [propertyId]);
    if (photos.length) {
      await client.query(
        `INSERT INTO "PropertyMedia" (id, "propertyId", kind, "storageKey", width, height, caption, "sortOrder")
         SELECT x.id, $1, x.kind::"MediaKind", x.url, x.width, x.height, x.caption, x.n
           FROM json_to_recordset($2::json) AS x(id text, kind text, url text, width int, height int, caption text, n int)`,
        [propertyId, JSON.stringify(photos.map((p, n) => ({
          id: `m_${randomBytes(10).toString("hex")}`, kind: p.kind === "floor_plan" ? "FLOOR_PLAN" : "PHOTO",
          url: p.url, width: p.width, height: p.height, caption: p.caption?.slice(0, 120) ?? null, n,
        })))],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

async function saveDetails(connection: Connection, row: Row | null, l: PublicListing, agent: Covered, country: CountryCode, places: Place[]): Promise<string> {
  const currency = MARKETS[country].currency;
  if (l.currency !== currency) throw new Refused(`The price must be in ${currency}.`);
  const place = findPlace(places, l.city, l.area);
  if (!place) throw new Refused(`The site does not know the place "${[l.area, l.city].filter(Boolean).join(", ") || "(empty)"}". Check the city and the area.`);
  const checked = validate(toValues(l, place.id, country), country);
  if ("error" in checked) throw new Refused(checked.error);

  const actor: Actor = { agentId: agent.id, userId: agent.userId, country, ipHash: "crm" };
  let id = row?.id;
  if (id) {
    // A listing can move to another agent in the CRM
    if (row!.agentId !== agent.id) await db()!.query(`UPDATE "Property" SET "agentId" = $2 WHERE id = $1`, [id, agent.id]);
    await updateListing(actor, id, checked.ok);
  } else {
    id = await createListing(actor, checked.ok, { connectionId: connection.id, listingId: l.id });
  }
  const at = position(l, place, country);
  const more = { ...extraTerms(l), lat: at.lat, lng: at.lng, showExactPin: at.exact };
  await db()!.query(
    `UPDATE "Property" p SET "priceNegotiable" = x."priceNegotiable", "associationDues" = x."associationDues",
       "rentDepositMonths" = x."rentDepositMonths", "rentAdvanceMonths" = x."rentAdvanceMonths", "minLeaseMonths" = x."minLeaseMonths",
       "floorLevel" = x."floorLevel", "unitType" = x."unitType", "reservationFee" = x."reservationFee", "downpaymentPercent" = x."downpaymentPercent",
       "downpaymentTermMonths" = x."downpaymentTermMonths", "spotCashDiscountPercent" = x."spotCashDiscountPercent",
       "institutionPropertyCode" = x."institutionPropertyCode", "minimumBidPrice" = x."minimumBidPrice", "saleMode" = x."saleMode"::"ForeclosureSaleMode",
       "auctionDate" = x."auctionDate", occupancy = x.occupancy::"OccupancyStatus", lat = x.lat, lng = x.lng, "showExactPin" = x."showExactPin",
       "crmSeenAt" = now()
      FROM json_to_record($2::json) AS x("priceNegotiable" boolean, "associationDues" numeric, "rentDepositMonths" int, "rentAdvanceMonths" int,
        "minLeaseMonths" int, "floorLevel" int, "unitType" text, "reservationFee" numeric, "downpaymentPercent" numeric, "downpaymentTermMonths" int,
        "spotCashDiscountPercent" numeric, "institutionPropertyCode" text, "minimumBidPrice" numeric, "saleMode" text, "auctionDate" timestamp,
        occupancy text, lat float8, lng float8, "showExactPin" boolean)
     WHERE p.id = $1`,
    [id, JSON.stringify(more)],
  );
  await savePhotos(id, l);
  return id;
}

/** Puts one listing on the site, or takes it off. Returns what to tell the CRM, or null when nothing changed since last time. */
async function saveListing(connection: Connection, l: CrmListing, agents: Covered[], places: Place[], country: CountryCode, limit: number): Promise<{ outcome: Outcome; done: () => Promise<void> } | null> {
  const row = await findRow(connection, l.id, agents.map((a) => a.id));
  const state = l.state;
  // Someone who is not under this licence cannot advertise here, so the broker answers for the listing
  const agent = (state !== "removed" && agents.find((a) => a.email === l.agent?.email.toLowerCase())) || agents[0];
  const wanted: AgentStatus = state === "published" ? "ACTIVE" : state === "sold" ? "SOLD" : state === "rented" ? "RENTED" : "PAUSED";
  const actor: Actor = { agentId: row?.agentId ?? agent.id, userId: agent.userId, country, ipHash: "crm", verified: agent.verification === "VERIFIED", ownLimit: false };
  const hash = createHash("sha256").update(JSON.stringify([l, agent.id, agent.verification])).digest("hex");
  if (row?.crmHash === hash && row.status === wanted) return null;
  // Remembered only after the CRM has heard about it, so a failed report is repeated by the nightly full read
  const done = async (id: string | undefined) => {
    if (id) await db()!.query(`UPDATE "Property" SET "crmHash" = $2 WHERE id = $1`, [id, hash]);
  };

  if (state !== "published") {
    // A refusal by the site's team stays a refusal
    if (row && row.status !== wanted && row.status !== "REJECTED") await setStatus(actor, row.id, wanted);
    return { outcome: { state: "removed" }, done: () => done(row?.id) };
  }
  if (row?.status === "REJECTED") {
    return { outcome: { state: "rejected", message: "Go Search Property took this listing down. Contact the site's team." }, done: async () => {} };
  }
  try {
    if (row?.status !== "ACTIVE" && (await liveOf(agents)) >= limit) {
      throw new Refused(`Your plan includes ${limit} live listings on Go Search Property. Pause one, or change your plan.`);
    }
    const id = await saveDetails(connection, row, l, agent, country, places);
    const result = await setStatus({ ...actor, agentId: agent.id }, id, "ACTIVE");
    if (result === "missing") throw new Error("the listing disappeared");
    if (result === "no_photos") throw new Refused("Add at least one photo.");
    if (typeof result === "object") throw new Error("unexpected limit");
    if (!actor.verified) return { outcome: { state: "in_review", message: "It appears once the agent's licence is checked." }, done: () => done(id) };
    const { rows } = await db()!.query<{ slug: string }>(`SELECT slug FROM "Property" WHERE id = $1`, [id]);
    return { outcome: { state: "live", url: `${site()}/property/${rows[0].slug}` }, done: () => done(id) };
  } catch (e) {
    if (!(e instanceof Refused) && !(e instanceof ListingError)) throw e;
    // The old version would show a price or details that are no longer true
    const now = await findRow(connection, l.id, agents.map((a) => a.id));
    if (now?.status === "ACTIVE") await setStatus({ ...actor, agentId: now.agentId }, now.id, "PAUSED");
    return { outcome: { state: "rejected", message: e.message }, done: async () => {} };
  }
}

/** Live listings of everyone under the connection, wherever they were written. */
async function liveOf(agents: Covered[]): Promise<number> {
  const { rows } = await db()!.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM "Property" WHERE "agentId" = ANY ($1) AND status = 'ACTIVE' AND "publishedAt" IS NOT NULL AND ("expiresAt" IS NULL OR "expiresAt" > now())`,
    [agents.map((a) => a.id)],
  );
  return rows[0].n;
}

/** The CRM subscription decides. A plan bought here earlier, or the launch offer, still counts when it gives more. */
async function readLimit(connection: Connection, agent: Covered, country: CountryCode, account: { plan: string; listings: number }): Promise<number> {
  const own = await effectivePlan(agent.id, country, agent.verification === "VERIFIED");
  const limit = Math.max(account.listings, own.plan.listings);
  await db()!.query(`UPDATE "CrmConnection" SET "planName" = $2, "listingLimit" = $3 WHERE id = $1`, [connection.id, account.plan, limit]);
  return limit;
}

/** After a smaller plan: the same days of grace as in enforce_plan_limits(), then the newest listings are paused. Runs once a day. */
async function enforceLimit(connection: Connection, limit: number): Promise<number> {
  const { rows } = await db()!.query<{ since: Date | null; due: boolean }>(
    `UPDATE "CrmConnection" c SET "overLimitSince" = CASE WHEN live.n > $2 THEN COALESCE(c."overLimitSince", now()) END
       FROM (SELECT count(*) AS n FROM "Property" WHERE "crmConnectionId" = $1 AND status = 'ACTIVE') live
      WHERE c.id = $1 RETURNING c."overLimitSince" AS since, c."overLimitSince" <= now() - make_interval(days => $3) AS due`,
    [connection.id, limit, OVER_LIMIT_GRACE_DAYS],
  );
  if (!rows[0]?.due) return 0;
  const { rowCount } = await db()!.query(
    `UPDATE "Property" SET status = 'PAUSED', "crmHash" = NULL, "updatedAt" = now()
      WHERE id IN (SELECT id FROM "Property" WHERE "crmConnectionId" = $1 AND status = 'ACTIVE' ORDER BY "publishedAt", id OFFSET $2)`,
    [connection.id, limit],
  );
  log("info", "crm.paused_over_limit", { connectionId: connection.id, limit, paused: rowCount });
  return rowCount ?? 0;
}

/** Listings that a complete read did not mention no longer exist in the CRM. */
async function pauseUnseen(connection: Connection): Promise<number> {
  const { rowCount } = await db()!.query(
    `UPDATE "Property" SET status = 'PAUSED', "crmHash" = NULL, "updatedAt" = now()
      WHERE "crmConnectionId" = $1 AND status = 'ACTIVE' AND ("crmSeenAt" IS NULL OR "crmSeenAt" < $2)`,
    [connection.id, connection.fullStartedAt],
  );
  return rowCount ?? 0;
}

/** Reads what changed since the last run. Once a day it reads everything, which also repairs what went wrong. Null: another run is busy. */
export async function syncConnection(id: string, deadline: number): Promise<SyncResult | null> {
  const connection = await lock(id);
  if (!connection) return null;
  const result: SyncResult = { read: 0, changed: false, error: null };
  try {
    const agents = await coveredAgents(connection.agentId);
    const country = countryOfLicence(agents[0].licenseType);
    const places = await placesIn(country);
    const crm = clientFor(connection);
    const limit = await readLimit(connection, agents[0], country, await crm.account());
    if (!connection.fullStartedAt && (!connection.fullSyncAt || Date.now() - connection.fullSyncAt.getTime() > FULL_READ_HOURS * 3_600_000)) {
      const { rows } = await db()!.query<{ at: Date }>(`UPDATE "CrmConnection" SET cursor = NULL, "fullStartedAt" = now() WHERE id = $1 RETURNING "fullStartedAt" AS at`, [id]);
      connection.cursor = null;
      connection.fullStartedAt = rows[0].at;
    }
    for (;;) {
      const page = await crm.listings(connection.cursor, 20);
      for (const listing of page.listings) {
        try {
          const saved = await saveListing(connection, listing, agents, places, country, limit);
          if (saved) {
            result.changed = true;
            await crm.report(listing.id, saved.outcome.state, { url: saved.outcome.url, message: saved.outcome.message });
            await saved.done();
          }
        } catch (e) {
          if (e instanceof CrmError && (e.status === 401 || e.status === 402)) throw e;
          // One listing must not hold up the others. The nightly full read tries it again
          log("error", "crm.listing_failed", { connectionId: id, listing: listing.id, error: e instanceof Error ? e.message : String(e) });
        }
      }
      result.read += page.listings.length;
      connection.cursor = page.cursor;
      await db()!.query(`UPDATE "CrmConnection" SET cursor = $2 WHERE id = $1`, [id, page.cursor]);
      if (!page.hasMore) {
        if (connection.fullStartedAt) {
          if (await pauseUnseen(connection)) result.changed = true;
          if (await enforceLimit(connection, limit)) result.changed = true;
          await db()!.query(`UPDATE "CrmConnection" SET "fullSyncAt" = now(), "fullStartedAt" = NULL WHERE id = $1`, [id]);
        }
        break;
      }
      if (Date.now() > deadline) break; // the next run goes on from the cursor
    }
  } catch (e) {
    result.error = crmProblem(e);
    log("warn", "crm.sync_failed", { connectionId: id, status: e instanceof CrmError ? e.status : undefined, error: e instanceof Error ? e.name : "unknown" });
  } finally {
    await unlock(id, result.error);
  }
  if (result.read) log("info", "crm.synced", { connectionId: id, read: result.read, changed: result.changed });
  return result;
}

/** Every connection, the one that waited longest first. */
export async function syncAll(deadline: number): Promise<{ connections: number; read: number; failed: number; changed: boolean }> {
  const { rows } = await db()!.query<{ id: string }>(`SELECT id FROM "CrmConnection" ORDER BY "lastSyncAt" NULLS FIRST`);
  const total = { connections: 0, read: 0, failed: 0, changed: false };
  for (const { id } of rows) {
    if (Date.now() > deadline) break;
    const r = await syncConnection(id, deadline);
    if (!r) continue;
    total.connections++;
    total.read += r.read;
    total.changed ||= r.changed;
    if (r.error) total.failed++;
  }
  return total;
}
