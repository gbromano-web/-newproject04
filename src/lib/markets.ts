// The markets the site serves. Everything that differs between the
// Philippines, the UAE, Saudi Arabia, Thailand and the UK (currency, labels, licences, paths) is
// read from here, so pages and components stay shared.

import type { ListingType, PropertyType } from "./ph/listings";

export type CountryCode = "PH" | "AE" | "SA" | "TH" | "GB" | "MY";

export interface Market {
  code: CountryCode;
  name: string; // "Philippines", "UAE", "Saudi Arabia"
  inName: string; // "in the Philippines", "in the UAE"
  currency: "PHP" | "AED" | "SAR" | "THB" | "GBP" | "MYR";
  locale: string;
  home: string;
  search: string;
  calculator: string;
  /** Transaction tabs offered in search, in order */
  listingTypes: ListingType[];
  listingTypeLabel: Record<ListingType, string>;
  /** Search tab labels ("Buy", "Rent", ...) */
  tabLabel: Record<ListingType, string>;
  propertyTypes: PropertyType[];
  propertyTypeLabel: Record<PropertyType, string>;
  propertyTypeNoun: Record<PropertyType, string>;
  /** Areas: the Philippines and Saudi Arabia quote square metres, the UAE square feet */
  areaUnit: "sqm" | "sqft";
  defaultRentPeriod: "MONTHLY" | "YEARLY";
  /** Badge for listings foreigners can buy outright */
  /** Null where foreigners can buy anything (the UK): no badge and no filter */
  ownershipBadge: string | null;
  ownershipFilter: { title: string; body: string } | null;
  saleSteps: number[];
  rentSteps: number[];
  locationPlaceholder: string;
  hasViber: boolean;
  privacyLaw: string;
  /** Short name for menus ("PH", "UAE", "KSA") and the pricing page path */
  short: string;
  pricing: string;
  /** IANA time zone for dates shown to agents */
  timeZone: string;
  /** Word for a plot of land: "lot" (PH) or "plot" */
  plotWord: string;
  /** Every listing needs an advertising permit or licence number shown on the ad */
  adNumberLabel?: string;
}

const PH: Market = {
  code: "PH",
  name: "Philippines",
  inName: "in the Philippines",
  currency: "PHP",
  locale: "en-PH",
  home: "/",
  search: "/search",
  calculator: "/calculator",
  listingTypes: ["SALE", "RENT", "PRE_SELLING", "FORECLOSED"],
  listingTypeLabel: { SALE: "For sale", RENT: "For rent", PRE_SELLING: "Pre-selling", FORECLOSED: "Foreclosed" },
  tabLabel: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "Pre-selling", FORECLOSED: "Foreclosed" },
  propertyTypes: ["CONDOMINIUM", "TOWNHOUSE", "HOUSE_AND_LOT", "LOT_ONLY", "COMMERCIAL", "AGRICULTURAL", "WAREHOUSE"],
  propertyTypeLabel: {
    CONDOMINIUM: "Condominium", TOWNHOUSE: "Townhouse", HOUSE_AND_LOT: "House and Lot", LOT_ONLY: "Lot Only",
    COMMERCIAL: "Commercial", AGRICULTURAL: "Agricultural", WAREHOUSE: "Warehouse",
  },
  propertyTypeNoun: {
    CONDOMINIUM: "Condominiums", TOWNHOUSE: "Townhouses", HOUSE_AND_LOT: "Houses and lots", LOT_ONLY: "Lots",
    COMMERCIAL: "Commercial properties", AGRICULTURAL: "Agricultural land", WAREHOUSE: "Warehouses",
  },
  areaUnit: "sqm",
  defaultRentPeriod: "MONTHLY",
  ownershipBadge: "Open to foreign buyers",
  ownershipFilter: {
    title: "Only condos open to foreign buyers",
    body: "Units the agent confirms are within the building's 40% foreign-ownership quota.",
  },
  saleSteps: [1_000_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 20_000_000, 50_000_000, 100_000_000],
  rentSteps: [10_000, 15_000, 25_000, 40_000, 60_000, 100_000, 200_000],
  locationPlaceholder: "City, barangay, district or project",
  hasViber: true,
  privacyLaw: "the Data Privacy Act of 2012",
  short: "PH",
  pricing: "/pricing",
  timeZone: "Asia/Manila",
  plotWord: "lot",
};

const AE: Market = {
  code: "AE",
  name: "UAE",
  inName: "in the UAE",
  currency: "AED",
  locale: "en-AE",
  home: "/uae",
  search: "/uae/search",
  calculator: "/uae/calculator",
  listingTypes: ["SALE", "RENT", "PRE_SELLING"],
  listingTypeLabel: { SALE: "For sale", RENT: "For rent", PRE_SELLING: "Off-plan", FORECLOSED: "Bank auction" },
  tabLabel: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "Off-plan", FORECLOSED: "Auction" },
  propertyTypes: ["CONDOMINIUM", "TOWNHOUSE", "HOUSE_AND_LOT", "LOT_ONLY", "COMMERCIAL", "WAREHOUSE"],
  propertyTypeLabel: {
    CONDOMINIUM: "Apartment", TOWNHOUSE: "Townhouse", HOUSE_AND_LOT: "Villa", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial", AGRICULTURAL: "Farm", WAREHOUSE: "Warehouse",
  },
  propertyTypeNoun: {
    CONDOMINIUM: "Apartments", TOWNHOUSE: "Townhouses", HOUSE_AND_LOT: "Villas", LOT_ONLY: "Plots",
    COMMERCIAL: "Commercial properties", AGRICULTURAL: "Farms", WAREHOUSE: "Warehouses",
  },
  areaUnit: "sqft",
  defaultRentPeriod: "YEARLY",
  ownershipBadge: "Freehold",
  ownershipFilter: {
    title: "Only freehold for all nationalities",
    body: "Properties in areas where foreigners can buy outright, as declared by the agent.",
  },
  saleSteps: [500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 20_000_000],
  rentSteps: [40_000, 60_000, 80_000, 100_000, 150_000, 250_000, 500_000],
  locationPlaceholder: "Emirate, community or building",
  hasViber: false,
  privacyLaw: "the UAE Personal Data Protection Law (Federal Decree-Law No. 45 of 2021)",
  short: "UAE",
  pricing: "/uae/pricing",
  timeZone: "Asia/Dubai",
  plotWord: "plot",
};

const SA: Market = {
  code: "SA",
  name: "Saudi Arabia",
  inName: "in Saudi Arabia",
  currency: "SAR",
  locale: "en-SA",
  home: "/saudi",
  search: "/saudi/search",
  calculator: "/saudi/calculator",
  listingTypes: ["SALE", "RENT", "PRE_SELLING"],
  listingTypeLabel: { SALE: "For sale", RENT: "For rent", PRE_SELLING: "Off-plan", FORECLOSED: "Auction" },
  tabLabel: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "Off-plan", FORECLOSED: "Auction" },
  propertyTypes: ["CONDOMINIUM", "TOWNHOUSE", "HOUSE_AND_LOT", "LOT_ONLY", "COMMERCIAL", "AGRICULTURAL", "WAREHOUSE"],
  propertyTypeLabel: {
    CONDOMINIUM: "Apartment", TOWNHOUSE: "Townhouse", HOUSE_AND_LOT: "Villa", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial", AGRICULTURAL: "Farm", WAREHOUSE: "Warehouse",
  },
  propertyTypeNoun: {
    CONDOMINIUM: "Apartments", TOWNHOUSE: "Townhouses", HOUSE_AND_LOT: "Villas", LOT_ONLY: "Plots",
    COMMERCIAL: "Commercial properties", AGRICULTURAL: "Farms", WAREHOUSE: "Warehouses",
  },
  areaUnit: "sqm",
  defaultRentPeriod: "YEARLY",
  ownershipBadge: "Open to non-Saudi buyers",
  ownershipFilter: {
    title: "Only homes non-Saudis can buy",
    body: "In a zone approved for non-Saudi ownership, as declared by the agent. In Makkah and Madinah, individual buyers must be Muslim.",
  },
  saleSteps: [500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 20_000_000],
  rentSteps: [30_000, 50_000, 75_000, 100_000, 150_000, 250_000, 500_000],
  locationPlaceholder: "City or district",
  hasViber: false,
  privacyLaw: "the Saudi Personal Data Protection Law (Royal Decree M/19 of 2021)",
  short: "KSA",
  pricing: "/saudi/pricing",
  timeZone: "Asia/Riyadh",
  plotWord: "plot",
  adNumberLabel: "REGA advertising licence",
};

const TH: Market = {
  code: "TH",
  name: "Thailand",
  inName: "in Thailand",
  currency: "THB",
  locale: "en-TH",
  home: "/thailand",
  search: "/thailand/search",
  calculator: "/thailand/calculator",
  listingTypes: ["SALE", "RENT", "PRE_SELLING"],
  listingTypeLabel: { SALE: "For sale", RENT: "For rent", PRE_SELLING: "Off-plan", FORECLOSED: "Bank sale" },
  tabLabel: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "Off-plan", FORECLOSED: "Bank sale" },
  propertyTypes: ["CONDOMINIUM", "TOWNHOUSE", "HOUSE_AND_LOT", "LOT_ONLY", "COMMERCIAL", "AGRICULTURAL", "WAREHOUSE"],
  propertyTypeLabel: {
    CONDOMINIUM: "Condo", TOWNHOUSE: "Townhouse", HOUSE_AND_LOT: "House or villa", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial", AGRICULTURAL: "Farm land", WAREHOUSE: "Warehouse",
  },
  propertyTypeNoun: {
    CONDOMINIUM: "Condos", TOWNHOUSE: "Townhouses", HOUSE_AND_LOT: "Houses and villas", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial properties", AGRICULTURAL: "Farm land", WAREHOUSE: "Warehouses",
  },
  areaUnit: "sqm",
  defaultRentPeriod: "MONTHLY",
  ownershipBadge: "Foreign freehold",
  ownershipFilter: {
    title: "Only condos foreigners can own",
    body: "Freehold condos with foreign quota available (up to 49% of each building), as declared by the agent. Foreigners can lease houses and land, not own them.",
  },
  saleSteps: [2_000_000, 3_000_000, 5_000_000, 7_000_000, 10_000_000, 15_000_000, 20_000_000, 30_000_000, 50_000_000],
  rentSteps: [10_000, 15_000, 20_000, 30_000, 50_000, 80_000, 150_000],
  locationPlaceholder: "Province, city or area",
  hasViber: false,
  privacyLaw: "Thailand's Personal Data Protection Act B.E. 2562 (2019)",
  short: "TH",
  pricing: "/thailand/pricing",
  timeZone: "Asia/Bangkok",
  plotWord: "land",
};

const GB: Market = {
  code: "GB",
  name: "United Kingdom",
  inName: "in the UK",
  currency: "GBP",
  locale: "en-GB",
  home: "/uk",
  search: "/uk/search",
  calculator: "/uk/calculator",
  listingTypes: ["SALE", "RENT", "PRE_SELLING"],
  listingTypeLabel: { SALE: "For sale", RENT: "To rent", PRE_SELLING: "New home", FORECLOSED: "Repossession" },
  tabLabel: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "New homes", FORECLOSED: "Repossessions" },
  propertyTypes: ["CONDOMINIUM", "TOWNHOUSE", "HOUSE_AND_LOT", "LOT_ONLY", "COMMERCIAL", "AGRICULTURAL", "WAREHOUSE"],
  propertyTypeLabel: {
    CONDOMINIUM: "Flat", TOWNHOUSE: "Terraced house", HOUSE_AND_LOT: "House", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial", AGRICULTURAL: "Farm", WAREHOUSE: "Warehouse",
  },
  propertyTypeNoun: {
    CONDOMINIUM: "Flats", TOWNHOUSE: "Terraced houses", HOUSE_AND_LOT: "Houses", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial properties", AGRICULTURAL: "Farms", WAREHOUSE: "Warehouses",
  },
  areaUnit: "sqft",
  defaultRentPeriod: "MONTHLY",
  // Anyone may buy property in the UK, so there is no ownership badge or filter
  ownershipBadge: null,
  ownershipFilter: null,
  saleSteps: [150_000, 250_000, 350_000, 500_000, 750_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000],
  rentSteps: [1_000, 1_500, 2_000, 2_500, 3_000, 4_000, 6_000, 10_000],
  locationPlaceholder: "City, area or postcode district",
  hasViber: false,
  privacyLaw: "the UK GDPR and the Data Protection Act 2018",
  short: "UK",
  pricing: "/uk/pricing",
  timeZone: "Europe/London",
  plotWord: "plot",
};

const MY: Market = {
  code: "MY",
  name: "Malaysia",
  inName: "in Malaysia",
  currency: "MYR",
  locale: "en-MY",
  home: "/malaysia",
  search: "/malaysia/search",
  calculator: "/malaysia/calculator",
  listingTypes: ["SALE", "RENT", "PRE_SELLING", "FORECLOSED"],
  listingTypeLabel: { SALE: "For sale", RENT: "For rent", PRE_SELLING: "New launch", FORECLOSED: "Auction" },
  tabLabel: { SALE: "Buy", RENT: "Rent", PRE_SELLING: "New launches", FORECLOSED: "Auctions" },
  propertyTypes: ["CONDOMINIUM", "TOWNHOUSE", "HOUSE_AND_LOT", "LOT_ONLY", "COMMERCIAL", "AGRICULTURAL", "WAREHOUSE"],
  propertyTypeLabel: {
    CONDOMINIUM: "Condo or serviced residence", TOWNHOUSE: "Terrace house", HOUSE_AND_LOT: "Semi-D or bungalow", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial", AGRICULTURAL: "Agricultural land", WAREHOUSE: "Factory or warehouse",
  },
  propertyTypeNoun: {
    CONDOMINIUM: "Condos and serviced residences", TOWNHOUSE: "Terrace houses", HOUSE_AND_LOT: "Semi-Ds and bungalows", LOT_ONLY: "Land",
    COMMERCIAL: "Commercial properties", AGRICULTURAL: "Agricultural land", WAREHOUSE: "Factories and warehouses",
  },
  areaUnit: "sqft",
  defaultRentPeriod: "MONTHLY",
  ownershipBadge: "Open to foreigners",
  ownershipFilter: {
    title: "Only homes foreigners can buy",
    body: "Homes the agent says are open to foreign buyers: at or above the state's minimum price for foreigners, and not Bumiputera or low-cost units. Each purchase needs the state's consent.",
  },
  saleSteps: [300_000, 500_000, 750_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000],
  rentSteps: [1_000, 1_500, 2_000, 3_000, 4_000, 6_000, 10_000, 15_000],
  locationPlaceholder: "State, city or area",
  hasViber: false,
  privacyLaw: "Malaysia's Personal Data Protection Act 2010",
  short: "MY",
  pricing: "/malaysia/pricing",
  timeZone: "Asia/Kuala_Lumpur",
  plotWord: "land",
  adNumberLabel: "KPKT advertising and sales permit",
};

export const MARKETS: Record<CountryCode, Market> = { PH, AE, SA, TH, GB, MY };

/**
 * Saudi Arabia goes live only once the portal holds REGA's FAL licence for
 * electronic real estate platforms: set NEXT_PUBLIC_SA_FAL_LICENCE (the licence
 * number, shown in the footer) and redeploy. Until then its pages, sign-up and
 * menus stay hidden. Read at build time.
 */
export const SA_FAL_LICENCE = (process.env.NEXT_PUBLIC_SA_FAL_LICENCE ?? "").trim() || null;
/**
 * The UK market is built but shown as "in progress" (menu "Soon", a notice at
 * /uk, no listings or agent sign-up) until NEXT_PUBLIC_UK_LIVE=1 is set and the
 * site redeployed. Before switching it on, apply the live database rules
 * (migration 26_uk_rules: UK agent check and listing trigger). Read at build time.
 */
export const UK_LIVE = process.env.NEXT_PUBLIC_UK_LIVE === "1";
// Thailand and Malaysia need no portal licence, so they are always live.
export const LIVE_COUNTRIES: CountryCode[] = ["PH", "AE", "TH", "MY", ...(UK_LIVE ? (["GB"] as const) : []), ...(SA_FAL_LICENCE ? (["SA"] as const) : [])];
export const isLive = (code: string | null | undefined): code is CountryCode => !!code && (LIVE_COUNTRIES as string[]).includes(code);

export const marketOf = (code: CountryCode | undefined | null): Market => MARKETS[code ?? "PH"] ?? PH;

/** The market a path belongs to, when the path says so (/uae/...). */
export function marketFromPath(path: string): CountryCode | null {
  if (path === "/uae" || path.startsWith("/uae/")) return "AE";
  if (path === "/saudi" || path.startsWith("/saudi/")) return "SA";
  if (path === "/thailand" || path.startsWith("/thailand/")) return "TH";
  if (path === "/uk" || path.startsWith("/uk/")) return "GB";
  if (path === "/malaysia" || path.startsWith("/malaysia/")) return "MY";
  if (path === "/" || path.startsWith("/search") || path.startsWith("/calculator")) return "PH";
  return null;
}
