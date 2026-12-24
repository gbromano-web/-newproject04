/**
 * The CRM's website connection (https://…/api/site/v1). Copied from the CRM's examples/website-client.ts;
 * keep the two in step. Server only: the key opens one workspace.
 */
import "server-only";

export interface CrmPhoto {
  id: string;
  kind: "photo" | "floor_plan";
  url: string;
  width: number;
  height: number;
  caption: string | null;
}

/** A listing that is no longer public. Take it down. */
export interface RemovedListing {
  id: string;
  reference: string;
  updatedAt: string;
  state: "removed";
}

export interface PublicListing {
  id: string;
  reference: string;
  updatedAt: string;
  state: "published" | "sold" | "rented";
  title: string;
  description: string | null;
  listingType: "sale" | "rent" | "pre_selling" | "foreclosed";
  propertyType: "condominium" | "townhouse" | "house_and_lot" | "lot_only" | "commercial" | "agricultural" | "warehouse";
  price: number | null;
  currency: string;
  rentPeriod: "monthly" | "yearly" | "daily" | null;
  priceNegotiable: boolean;
  associationDues: number | null;
  floorArea: number | null;
  lotArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parkingSlots: number | null;
  furnishing: "fully_furnished" | "semi_furnished" | "unfurnished" | "bare" | null;
  titleType: "tct" | "cct" | "oct" | "tax_declaration" | "contract_to_sell" | null;
  foreignOwnership: boolean;
  countryCode: string | null;
  city: string | null;
  area: string | null;
  addressLine: string | null;
  latitude: number | null;
  longitude: number | null;
  /** False: the position is rounded to about 1 km. */
  isExactPosition: boolean;
  adPermitNumber: string | null;
  videoUrl: string | null;
  tourUrl: string | null;
  details: { key: string; label: string; value: unknown }[];
  /** In order. The first one is the cover. */
  photos: CrmPhoto[];
  priceChanges: { oldPrice: number; newPrice: number; currency: string; changedAt: string }[];
  agent: { name: string | null; email: string } | null;
  publishedAt: string | null;
}

export type CrmListing = RemovedListing | PublicListing;

export interface CrmLead {
  /** The website's own id of the lead. Sending it again creates nothing new. */
  id: string;
  /** The CRM's id of the listing. */
  listingId?: string;
  intent?: "buy" | "rent";
  agentEmail?: string;
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
  financing?: string;
  channel?: string;
  /** Dates with a time zone, for example new Date().toISOString(). */
  preferredContactAt?: string;
  consentAt?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  landingPage?: string;
  referrer?: string;
}

export class CrmError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
  /** Worth sending again later. Other errors need a person. */
  get isTemporary() {
    return this.status === 429 || this.status >= 500;
  }
}

/** `address` ends in /api/site/v1. Both values come from Settings > Websites in the CRM. */
export function crmClient(address: string, key: string) {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(`${address}${path}`, {
      method,
      headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      const problem = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new CrmError(response.status, problem?.error?.message ?? `The CRM answered ${response.status}.`);
    }
    return (await response.json()) as T;
  }

  /** One page of changes, oldest first. */
  const listings = (cursor: string | null, limit = 50) =>
    call<{ listings: CrmListing[]; cursor: string | null; hasMore: boolean }>("GET", `/listings?limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);

  return {
    listings,
    /**
     * Fetches everything that changed since `cursor`. Store the cursor inside `save`, in the same
     * transaction as the listings. If `save` fails, the next run starts at the same place.
     */
    async sync(cursor: string | null, save: (listings: CrmListing[], cursor: string) => Promise<void>): Promise<void> {
      let at = cursor;
      for (;;) {
        const page = await listings(at);
        if (page.listings.length > 0 && page.cursor) await save(page.listings, page.cursor);
        at = page.cursor;
        if (!page.hasMore) return;
      }
    },
    /** Tells the CRM what became of a listing, so that agents see it there. */
    report: (listingId: string, state: "in_review" | "live" | "rejected" | "removed", extra: { url?: string; message?: string } = {}) =>
      call<{ ok: true }>("PUT", `/listings/${listingId}/status`, { state, ...extra }),
    /** The plan of the workspace. `listings` is how many it may have live on the property portal. */
    account: () => call<{ workspace: string; plan: string; listings: number }>("GET", "/account"),
    sendLead: (lead: CrmLead) => call<{ contactId: string; opportunityId: string | null; isNew: boolean }>("POST", "/leads", lead),
  };
}
