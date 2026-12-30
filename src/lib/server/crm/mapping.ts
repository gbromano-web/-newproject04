import { MARKETS, type CountryCode } from "@/lib/markets";
import type { PublicListing } from "./client";

/** Turns a CRM listing into what the site's own listing form holds, so both go through the same checks. No I/O here. */

const SQFT_PER_SQM = 10.7639;

export type Place = { id: string; name: string; displayName: string; aliases: string[]; ancestorIds: string[]; level: string; lat: number; lng: number };

const plain = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** "City of Taguig" and "Taguig City" are Taguig. Tried only when the full name finds nothing, because Cebu City is not Cebu. */
const short = (s: string) => plain(s).replace(/^city of /, "").replace(/ city$/, "");

function named(places: Place[], name: string): Place[] {
  for (const form of [plain, short]) {
    const wanted = form(name);
    const found = wanted ? places.filter((p) => [p.name, p.displayName, ...p.aliases].some((n) => form(n) === wanted)) : [];
    if (found.length) return found;
  }
  return [];
}

const LEVELS = ["CITY", "MUNICIPALITY", "DISTRICT", "PROVINCE", "BARANGAY", "REGION"];

/** The area inside the city; else the city; else an area whose name exists only once. Never a guess between two places. */
export function findPlace(places: Place[], city: string | null, area: string | null): Place | null {
  const cities = city ? named(places, city) : [];
  const areas = area ? named(places, area) : [];
  const inside = areas.filter((a) => cities.some((c) => c.id === a.id || a.ancestorIds.includes(c.id)));
  if (inside.length === 1) return inside[0];
  for (const level of LEVELS) {
    const at = cities.filter((c) => c.level === level);
    if (at.length === 1) return at[0];
    if (at.length > 1) return null;
  }
  return !city && areas.length === 1 ? areas[0] : null;
}

const BOUNDS: Record<CountryCode, [number, number, number, number]> = { PH: [4, 22, 116, 128], AE: [22, 27, 51, 57], SA: [16, 32.5, 34, 56], TH: [5.5, 20.5, 97.3, 105.7], GB: [49.8, 61, -8.7, 2], MY: [0.8, 7.5, 99.5, 119.5] };

/** The CRM's position when it is in the country, else the place's own. */
export function position(l: PublicListing, place: Place, country: CountryCode): { lat: number; lng: number; exact: boolean } {
  const [south, north, west, east] = BOUNDS[country];
  const { latitude: lat, longitude: lng } = l;
  if (lat !== null && lng !== null && lat >= south && lat <= north && lng >= west && lng <= east) return { lat, lng, exact: l.isExactPosition };
  return { lat: place.lat, lng: place.lng, exact: false };
}

const detail = (l: PublicListing, key: string) => l.details.find((d) => d.key === key)?.value;
const words = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const number = (l: PublicListing, key: string, min: number, max: number, whole = true): number | null => {
  const n = Number(words(detail(l, key)) || NaN);
  return Number.isFinite(n) && n >= min && n <= max && (!whole || Number.isInteger(n)) ? n : null;
};
const day = (l: PublicListing, key: string) => /^(\d{4})-(\d{2})-(\d{2})/.exec(words(detail(l, key)));
const str = (n: number | null) => (n === null ? "" : String(n));

export function toValues(l: PublicListing, locationId: string, country: CountryCode) {
  const area = (sqm: number | null) => (sqm === null ? "" : (MARKETS[country].areaUnit === "sqft" ? sqm * SQFT_PER_SQM : sqm).toFixed(2));
  const turnover = day(l, "turnover_date");
  return {
    title: l.title.replace(/\s+/g, " ").trim(),
    description: (l.description ?? "").trim(),
    listingType: l.listingType.toUpperCase(),
    propertyType: l.propertyType.toUpperCase(),
    price: l.price === null ? "" : l.price.toFixed(2),
    rentPeriod: (l.rentPeriod ?? "").toUpperCase(),
    rentCheques: words(detail(l, "rent_cheques")),
    locationId,
    addressLine: (l.addressLine ?? "").slice(0, 200),
    bedrooms: str(l.bedrooms),
    // The site counts whole bathrooms
    bathrooms: l.bathrooms === null ? "" : String(Math.floor(l.bathrooms)),
    parkingSlots: str(l.parkingSlots),
    floorArea: area(l.floorArea),
    lotArea: area(l.lotArea),
    furnishing: (l.furnishing ?? "").toUpperCase(),
    titleType: (l.titleType ?? "").toUpperCase(),
    foreignOwnershipEligible: l.foreignOwnership,
    turnoverQuarter: turnover ? String(Math.ceil(Number(turnover[2]) / 3)) : "",
    turnoverYear: turnover?.[1] ?? "",
    foreclosingInstitution: words(detail(l, "foreclosing_institution")).slice(0, 120),
    adPermitNumber: l.adPermitNumber ?? "",
    // UK material information, from the CRM's details when it has them
    tenure: words(detail(l, "tenure")).toUpperCase().replace(/ /g, "_"),
    leaseYears: words(detail(l, "lease_years_remaining")),
    serviceCharge: words(detail(l, "service_charge_yearly")),
    groundRent: words(detail(l, "ground_rent_yearly")),
    councilTaxBand: words(detail(l, "council_tax_band")).toUpperCase(),
    epcRating: words(detail(l, "epc_rating")).toUpperCase(),
    deposit: words(detail(l, "deposit")),
  };
}

/** Terms that the site shows but its own form does not ask for. A value out of range is left out. */
export function extraTerms(l: PublicListing) {
  const rent = l.listingType === "rent";
  const preselling = l.listingType === "pre_selling";
  const foreclosed = l.listingType === "foreclosed";
  const occupancy = words(detail(l, "occupancy")).toUpperCase();
  const saleMode = words(detail(l, "sale_mode")).toUpperCase().replace(/ /g, "_");
  const auction = day(l, "auction_date");
  return {
    priceNegotiable: l.priceNegotiable,
    associationDues: l.associationDues,
    rentDepositMonths: rent ? number(l, "deposit_months", 0, 24) : null,
    rentAdvanceMonths: rent ? number(l, "advance_months", 0, 24) : null,
    minLeaseMonths: rent ? number(l, "min_lease_months", 1, 120) : null,
    floorLevel: number(l, "floor_level", -5, 200),
    unitType: words(detail(l, "unit_type")).slice(0, 60) || null,
    reservationFee: preselling ? number(l, "reservation_fee", 0, 1e9, false) : null,
    downpaymentPercent: preselling ? number(l, "downpayment_percent", 0, 100, false) : null,
    downpaymentTermMonths: preselling ? number(l, "downpayment_months", 1, 360) : null,
    spotCashDiscountPercent: preselling ? number(l, "spot_cash_discount", 0, 100, false) : null,
    institutionPropertyCode: foreclosed ? words(detail(l, "institution_code")).slice(0, 60) || null : null,
    minimumBidPrice: foreclosed ? number(l, "minimum_bid", 1, 1e12, false) : null,
    saleMode: foreclosed && ["NEGOTIATED", "PUBLIC_AUCTION", "SEALED_BID"].includes(saleMode) ? saleMode : null,
    auctionDate: foreclosed && auction ? auction[0] : null,
    occupancy: foreclosed && ["VACANT", "OCCUPIED", "UNKNOWN"].includes(occupancy) ? occupancy : null,
  };
}
