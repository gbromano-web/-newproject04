import "server-only";
import { NextResponse } from "next/server";
import { agentOf, publicAgent, type PhListing } from "@/lib/ph/listings";
import { photoUrl, resolvePhoto } from "@/lib/ph/photos";
import { ipHash, log, rateLimit } from "./request";

/**
 * JSON for the mobile app (mobile/). Read-only, public listing data only:
 * agents' numbers are never included (the app asks /api/ph/leads/call, like the site).
 * Version 1; add fields freely, never rename or remove them while old app versions are in use.
 */
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://gosearchproperty.com").replace(/\/$/, "");
const abs = (u: string) => (/^https?:\/\//.test(u) ? u : `${SITE}${u}`);

export type ApiPhoto = { url: string; thumb: string; alt: string };

function photos(l: PhListing): ApiPhoto[] {
  return l.photos.map((img) => {
    const p = resolvePhoto(img);
    return { url: abs(photoUrl(p, 1280)), thumb: abs(photoUrl(p, 640)), alt: p.alt };
  });
}

/** What a list card needs. */
export function summary(l: PhListing) {
  const [cover] = photos(l);
  return {
    id: l.id, slug: l.slug, country: l.country ?? "PH", title: l.title, listingType: l.listingType, propertyType: l.propertyType,
    price: l.price, rentPeriod: l.rentPeriod ?? null, bedrooms: l.bedrooms ?? null, bathrooms: l.bathrooms ?? null,
    floorAreaSqm: l.floorAreaSqm ?? null, lotAreaSqm: l.lotAreaSqm ?? null, location: l.locationLabel, city: l.city,
    photo: cover ?? null, featured: !!l.featured, listedAt: l.listedAt,
  };
}

/** Everything the listing screen shows, with the agent minus their numbers. */
export function detail(l: PhListing) {
  const agent = publicAgent(agentOf(l));
  return {
    ...summary(l),
    description: l.description, photos: photos(l), parking: l.parking ?? null, furnishing: l.furnishing ?? null, titleType: l.titleType ?? null,
    province: l.province, lat: l.lat, lng: l.lng, amenities: l.amenities, nearby: l.nearby, foreignBuyerEligible: !!l.foreignBuyerEligible,
    rentCheques: l.rentCheques ?? null, adPermit: l.adPermit ?? null, adPermitLabel: l.adPermitLabel ?? null,
    turnoverQuarter: l.turnoverQuarter ?? null, turnoverYear: l.turnoverYear ?? null, reservationFee: l.reservationFee ?? null,
    downpaymentPercent: l.downpaymentPercent ?? null, downpaymentMonths: l.downpaymentMonths ?? null,
    foreclosingInstitution: l.foreclosingInstitution ?? null, minimumBid: l.minimumBid ?? null, occupancy: l.occupancy ?? null,
    webUrl: `${SITE}/property/${l.slug}`,
    agent: {
      name: agent.name, initials: agent.initials, license: agent.license, office: agent.office ?? null, verified: agent.verified,
      agency: agent.agency, languages: agent.languages, replyTime: agent.replyTime, phoneHint: agent.phoneHint,
    },
  };
}

// Public, read-only data with no cookies: any origin may read it (the app's web preview, maps, partners).
// Writes (inquiries, numbers) stay same-origin or native-app only.
const HEADERS = { "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300", "x-robots-tag": "noindex", "access-control-allow-origin": "*" };

export const ok = (body: unknown) => NextResponse.json(body, { headers: HEADERS });
export const fail = (status: number, error: string, extra: Record<string, string> = {}) =>
  NextResponse.json({ error }, { status, headers: { "cache-control": "no-store", "access-control-allow-origin": "*", ...extra } });

/** 120 requests a minute per visitor: plenty for scrolling, too few for bulk copying. */
export async function limited(req: Request): Promise<Response | null> {
  const ip = ipHash(req);
  const r = await rateLimit(`api:v1:${ip}`, 120, 60_000);
  if (r.ok) return null;
  log("warn", "api.rate_limited", { ipHash: ip });
  return fail(429, "Too many requests. Please wait a minute.", { "retry-after": String(r.retryAfter) });
}
