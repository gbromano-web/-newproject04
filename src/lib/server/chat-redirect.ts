import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { agentOf, type PhAgent, type PhListing } from "@/lib/ph/listings";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { getListingById } from "./listings-repo";
import { saveLead } from "./leads";
import { ipHash, isBot, log, rateLimit, requestId } from "./request";

// Redirect responses must never be cached or indexed: each click is a lead
const NO_STORE = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };

/**
 * Shared handler for "Chat on Viber / WhatsApp": records the lead (skipping
 * crawlers, link previews and repeat clicks), then sends the visitor to the app.
 * Capped at 20 per visitor per 10 minutes, since each redirect carries the agent's number.
 */
export async function chatRedirect(req: NextRequest, channel: "VIBER" | "WHATSAPP", target: (agent: PhAgent, listing: PhListing) => string) {
  const rid = requestId(req);
  // Sample agents' numbers are made up but dialable: never send anyone there
  if (SAMPLE_DATA) return NextResponse.redirect(new URL("/search", req.url), { status: 302, headers: NO_STORE });
  try {
    const id = req.nextUrl.searchParams.get("listing");
    const listing = id ? await getListingById(id) : undefined;
    if (!listing) return NextResponse.redirect(new URL("/search", req.url), { status: 302, headers: NO_STORE });
    const agent = agentOf(listing);
    const ip = ipHash(req);
    // Each redirect reveals a number: cap them per visitor so they can't be harvested in bulk
    const cap = await rateLimit(`chatcap:${ip}`, 20, 10 * 60_000);
    if (!cap.ok) {
      log("warn", "lead.chat_rate_limited", { requestId: rid, ipHash: ip, channel });
      return new Response("Too many chat links opened. Please wait a few minutes and try again.", {
        status: 429, headers: { "content-type": "text/plain; charset=utf-8", "retry-after": String(cap.retryAfter), ...NO_STORE },
      });
    }
    // One lead per visitor, listing and channel every 30 minutes, so double taps are not counted twice
    const first = (await rateLimit(`chat:${channel}:${listing.id}:${ip}`, 1, 30 * 60_000)).ok;
    if (!isBot(req) && first) {
      // Saving must not block the hand-off to the chat app: on failure, log and still redirect
      await saveLead({ channel, propertyId: listing.id, agentId: listing.agentId, ipHash: ip, userAgent: req.headers.get("user-agent") })
        .then((r) => log("info", "lead.created", { requestId: rid, channel, listingId: listing.id, agentId: listing.agentId, ipHash: ip, stored: r.stored }))
        .catch((e) => log("error", "lead.save_failed", { requestId: rid, channel, listingId: listing.id, error: e instanceof Error ? e.message : String(e) }));
    }
    // Plain Response: NextResponse.redirect normalises custom schemes such as viber://
    return new Response(null, { status: 302, headers: { Location: target(agent, listing), ...NO_STORE } });
  } catch (e) {
    log("error", "lead.chat_failed", { requestId: rid, channel, error: e instanceof Error ? e.message : String(e) });
    return NextResponse.redirect(new URL("/search", req.url), { status: 302, headers: NO_STORE });
  }
}
