/**
 * The website's API (gosearchproperty.com). Listings are public and read-only
 * (/api/v1); inquiries, "Show number" and chat links use the same endpoints as
 * the website, so every lead lands in the agent's Leads CRM the same way.
 * EXPO_PUBLIC_API_URL points the app at another server (local tests, previews).
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || "https://gosearchproperty.com").replace(/\/$/, "");

export type Country = "PH" | "AE";
export type ListingType = "SALE" | "RENT" | "PRE_SELLING" | "FORECLOSED";
export type Photo = { url: string; thumb: string; alt: string };

export type ListingSummary = {
  id: string;
  slug: string;
  country: Country;
  title: string;
  listingType: ListingType;
  propertyType: string;
  price: number;
  rentPeriod: "MONTHLY" | "YEARLY" | "DAILY" | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floorAreaSqm: number | null;
  lotAreaSqm: number | null;
  location: string;
  city: string;
  photo: Photo | null;
  featured: boolean;
  listedAt: string;
};

export type ListingDetail = ListingSummary & {
  description: string;
  photos: Photo[];
  parking: number | null;
  furnishing: string | null;
  province: string;
  amenities: string[];
  foreignBuyerEligible: boolean;
  rentCheques: number | null;
  adPermit: string | null;
  adPermitLabel: string | null;
  turnoverQuarter: number | null;
  turnoverYear: number | null;
  foreclosingInstitution: string | null;
  webUrl: string;
  agent: {
    name: string;
    initials: string;
    license: string;
    office: string | null;
    verified: boolean;
    agency: string;
    languages: string[];
    replyTime: string;
    phoneHint: string;
  };
};

export type Filters = { country: Country; type?: ListingType; location?: string; sort?: "featured" | "newest" | "price-asc" | "price-desc" };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers: { accept: "application/json", ...(init?.headers ?? {}) } });
  } catch {
    throw new ApiError("No connection. Check your internet and try again.", 0);
  }
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(body.error ?? "Something went wrong. Please try again.", res.status);
  return body;
}

export function searchListings(f: Filters) {
  const q = new URLSearchParams({ country: f.country });
  if (f.type) q.set("type", f.type);
  if (f.location?.trim()) q.set("location", f.location.trim());
  if (f.sort) q.set("sort", f.sort);
  return call<{ listings: ListingSummary[] }>(`/api/v1/listings?${q}`).then((r) => r.listings);
}

export const getListing = (slug: string) =>
  call<{ listing: ListingDetail }>(`/api/v1/listings/${encodeURIComponent(slug)}`).then((r) => r.listing);

export type Inquiry = { listingId: string; name: string; email: string; mobile?: string; message?: string; consent: true };

export const sendInquiry = (i: Inquiry) =>
  call<{ ok: true }>("/api/ph/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(i) });

/** The agent's number, one listing at a time (recorded as a call lead for the agent). */
export const revealNumber = (listingId: string) =>
  call<{ mobile: string; display: string }>("/api/ph/leads/call", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ listingId }),
  });

/** Opens WhatsApp or Viber through the website, which records the lead and redirects to the app. */
export const chatUrl = (channel: "whatsapp" | "viber", listingId: string) => `${API_URL}/api/ph/leads/${channel}?listing=${encodeURIComponent(listingId)}`;
