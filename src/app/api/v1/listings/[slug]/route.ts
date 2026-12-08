import { getListing } from "@/lib/server/listings-repo";
import { detail, fail, limited, ok } from "@/lib/server/mobile-api";
import { log } from "@/lib/server/request";

/** GET /api/v1/listings/<slug>: one live listing, without the agent's numbers. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const { slug } = await params;
  try {
    const listing = await getListing(slug.slice(0, 200));
    if (!listing) return fail(404, "Listing not found.");
    return ok({ listing: detail(listing) });
  } catch (e) {
    log("error", "api.listing_failed", { error: e instanceof Error ? e.name : "unknown" });
    return fail(503, "Listings are temporarily unavailable.");
  }
}
