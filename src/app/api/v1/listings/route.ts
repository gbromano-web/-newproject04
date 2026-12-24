import { LIVE_COUNTRIES, isLive } from "@/lib/markets";
import { parseFilters } from "@/lib/ph/search";
import { searchListings } from "@/lib/server/listings-repo";
import { fail, limited, ok, summary } from "@/lib/server/mobile-api";
import { log } from "@/lib/server/request";

/** GET /api/v1/listings?country=PH|AE|SA&location=&type=&propertyType=&minPrice=&maxPrice=&beds=&sort=&foreignEligible=1 */
export async function GET(req: Request) {
  const blocked = await limited(req);
  if (blocked) return blocked;
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const country = !q.country ? "PH" : isLive(q.country) ? q.country : null;
  if (!country) return fail(400, `country must be ${LIVE_COUNTRIES.join(", ")}.`);
  try {
    const listings = await searchListings(parseFilters(q, country));
    return ok({ country, count: listings.length, listings: listings.map(summary) });
  } catch (e) {
    log("error", "api.listings_failed", { error: e instanceof Error ? e.name : "unknown" });
    return fail(503, "Listings are temporarily unavailable.");
  }
}
