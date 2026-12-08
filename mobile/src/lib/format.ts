import type { Country, ListingType } from "./api";

/** Same display rules as the website (src/lib/ph/format.ts): ₱4.8M, AED 2.45M, ₱35,000/mo. */
const SYMBOL = { PH: "₱", AE: "AED " } as const;
const full = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 });
const trim = (n: number, d: number) => String(Number(n.toFixed(d)));

export function money(value: number, country: Country) {
  const s = SYMBOL[country];
  const a = Math.abs(value);
  if (a >= 1e9) return `${s}${trim(value / 1e9, 2)}B`;
  if (a >= 1e6) return `${s}${trim(value / 1e6, 2)}M`;
  return `${s}${full.format(value)}`;
}

const RENT = { MONTHLY: "/mo", YEARLY: "/yr", DAILY: "/day" } as const;

export const price = (l: { price: number; country: Country; listingType: ListingType; rentPeriod: keyof typeof RENT | null }) =>
  `${money(l.price, l.country)}${l.listingType === "RENT" && l.rentPeriod ? RENT[l.rentPeriod] : ""}`;

/** The Philippines quotes square metres, the UAE square feet. */
export const area = (sqm: number | null, country: Country) =>
  sqm == null ? null : country === "AE" ? `${full.format(sqm * 10.7639)} sqft` : `${full.format(sqm)} sqm`;

export const MARKETS = {
  PH: {
    name: "Philippines",
    flag: "🇵🇭",
    types: ["SALE", "RENT", "PRE_SELLING", "FORECLOSED"] as ListingType[],
    tab: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "Pre-selling", FORECLOSED: "Foreclosed" } as Record<ListingType, string>,
    placeholder: "City, barangay or project",
    viber: true,
  },
  AE: {
    name: "UAE",
    flag: "🇦🇪",
    types: ["SALE", "RENT", "PRE_SELLING"] as ListingType[],
    tab: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "Off-plan", FORECLOSED: "Auction" } as Record<ListingType, string>,
    placeholder: "Emirate, community or building",
    viber: false,
  },
} as const;

export const TYPE_LABEL: Record<string, string> = {
  CONDOMINIUM: "Condo", TOWNHOUSE: "Townhouse", HOUSE_AND_LOT: "House and lot", LOT_ONLY: "Lot",
  COMMERCIAL: "Commercial", AGRICULTURAL: "Farm lot", WAREHOUSE: "Warehouse",
};

export function facts(l: { bedrooms: number | null; bathrooms: number | null; floorAreaSqm: number | null; lotAreaSqm: number | null; country: Country }) {
  return [
    l.bedrooms != null ? (l.bedrooms === 0 ? "Studio" : `${l.bedrooms} bed`) : null,
    l.bathrooms != null ? `${l.bathrooms} bath` : null,
    area(l.floorAreaSqm ?? l.lotAreaSqm, l.country),
  ].filter(Boolean).join(" · ");
}
