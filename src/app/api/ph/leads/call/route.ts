import { NextResponse } from "next/server";
import { agentOf } from "@/lib/ph/listings";
import { prettyPhone } from "@/lib/phone-format";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { BOT_BLOCKED, blockedAsBot } from "@/lib/server/bot-check";
import { getListingById } from "@/lib/server/listings-repo";
import { saveLead } from "@/lib/server/leads";
import { ipHash, isBot, log, rateLimit, requestId } from "@/lib/server/request";

/**
 * "Show number" on a listing: the agent's mobile is never in the page itself, so
 * scrapers can't harvest it. A visitor gets it here, one listing at a time,
 * limited per visitor and checked by BotID; the first reveal per visitor and
 * listing every 30 minutes is recorded as a CALL lead for the agent.
 */
const NO_STORE = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };
const fail = (status: number, error: string, extra: Record<string, string> = {}) => NextResponse.json({ error }, { status, headers: { ...NO_STORE, ...extra } });

export async function POST(req: Request) {
  const rid = requestId(req);
  if (SAMPLE_DATA) return fail(503, "Numbers are shown when real listings go live.");
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail(415, "Send JSON.");
  const raw = await req.text();
  if (raw.length > 1024) return fail(413, "Too long.");
  const ip = ipHash(req);
  const limit = await rateLimit(`reveal:${ip}`, 15, 10 * 60_000);
  if (!limit.ok) {
    log("warn", "lead.reveal_rate_limited", { requestId: rid, ipHash: ip });
    return fail(429, "You've viewed a lot of numbers. Please wait a few minutes.", { "retry-after": String(limit.retryAfter) });
  }
  if (await blockedAsBot("reveal_number")) return fail(403, BOT_BLOCKED);
  let listingId: unknown;
  try {
    listingId = (JSON.parse(raw) as { listingId?: unknown }).listingId;
  } catch {
    return fail(400, "That request could not be read.");
  }
  const listing = typeof listingId === "string" && listingId.length <= 64 ? await getListingById(listingId) : undefined;
  if (!listing) return fail(404, "Listing not found.");
  const mobile = agentOf(listing).mobile;
  if ((await rateLimit(`chat:CALL:${listing.id}:${ip}`, 1, 30 * 60_000)).ok && !isBot(req)) {
    await saveLead({ channel: "CALL", propertyId: listing.id, agentId: listing.agentId, ipHash: ip, userAgent: req.headers.get("user-agent") })
      .then((r) => log("info", "lead.created", { requestId: rid, channel: "CALL", listingId: listing.id, agentId: listing.agentId, ipHash: ip, stored: r.stored }))
      .catch((e) => log("error", "lead.save_failed", { requestId: rid, channel: "CALL", listingId: listing.id, error: e instanceof Error ? e.message : String(e) }));
  }
  return NextResponse.json({ mobile, display: prettyPhone(mobile) }, { headers: NO_STORE });
}
