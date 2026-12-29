// United Kingdom: mortgage estimate and the tax on buying a home, which differs
// by nation. General information, not advice. Check each April (tax year) and
// the mortgage rates each quarter. Sources are listed with each table.
import { monthlyAmortization } from "../ph/financing";
import type { Nation } from "./locations";

export type Buyer = "FIRST_TIME" | "MOVER" | "ADDITIONAL";
export const BUYER_LABEL: Record<Buyer, string> = {
  FIRST_TIME: "A first-time buyer",
  MOVER: "Replacing my main home",
  ADDITIONAL: "Buying a second home or to let",
};

type Band = [upTo: number, rate: number]; // rate applies to the slice up to `upTo`

/** Tax on `price` charged slice by slice through `bands` (last band upTo = Infinity) */
export function sliceTax(price: number, bands: Band[], extraPct = 0): number {
  let tax = 0;
  let from = 0;
  for (const [upTo, rate] of bands) {
    if (price <= from) break;
    tax += ((Math.min(price, upTo) - from) * (rate + extraPct)) / 100;
    from = upTo;
  }
  return tax;
}

/**
 * England and Northern Ireland, Stamp Duty Land Tax, from 1 April 2025 (gov.uk).
 * First-time buyers: 0% to £300,000 and 5% to £500,000, only if the price is
 * £500,000 or less. Additional homes: +5% on every band (from £40,000).
 * Buyers not resident in the UK: a further +2% on every band.
 */
export const SDLT: Band[] = [[125_000, 0], [250_000, 2], [925_000, 5], [1_500_000, 10], [Infinity, 12]];
export const SDLT_FTB: Band[] = [[300_000, 0], [500_000, 5]];
export const SDLT_FTB_MAX = 500_000;
export const SDLT_ADDITIONAL_PCT = 5;
export const SDLT_NON_RESIDENT_PCT = 2;

/**
 * Scotland, Land and Buildings Transaction Tax (Revenue Scotland; unchanged in
 * the Scottish Budget 2026-27). First-time buyers' nil band runs to £175,000.
 * Additional homes: Additional Dwelling Supplement of 8% on the whole price.
 */
export const LBTT: Band[] = [[145_000, 0], [250_000, 2], [325_000, 5], [750_000, 10], [Infinity, 12]];
export const LBTT_FTB: Band[] = [[175_000, 0], [250_000, 2], [325_000, 5], [750_000, 10], [Infinity, 12]];
export const LBTT_ADS_PCT = 8;

/** Wales, Land Transaction Tax (Welsh Revenue Authority). No first-time buyer relief. */
export const LTT: Band[] = [[225_000, 0], [400_000, 6], [750_000, 7.5], [1_500_000, 10], [Infinity, 12]];
/** Higher residential rates from 11 December 2024, for additional homes */
export const LTT_HIGHER: Band[] = [[180_000, 5], [250_000, 8.5], [400_000, 10], [750_000, 12.5], [1_500_000, 15], [Infinity, 17]];

export const TAX_NAME: Record<Nation, string> = {
  ENGLAND: "Stamp Duty Land Tax",
  NORTHERN_IRELAND: "Stamp Duty Land Tax",
  SCOTLAND: "Land and Buildings Transaction Tax",
  WALES: "Land Transaction Tax",
};

/** Tax on buying a home. Surcharges of £40,000 and under do not apply (cheap additional homes). */
export function purchaseTax(price: number, nation: Nation, buyer: Buyer, nonResident: boolean): number {
  if (nation === "SCOTLAND") {
    const base = sliceTax(price, buyer === "FIRST_TIME" ? LBTT_FTB : LBTT);
    return base + (buyer === "ADDITIONAL" && price >= 40_000 ? (price * LBTT_ADS_PCT) / 100 : 0);
  }
  if (nation === "WALES") return sliceTax(price, buyer === "ADDITIONAL" && price >= 40_000 ? LTT_HIGHER : LTT);
  // England and Northern Ireland
  const nr = nonResident ? SDLT_NON_RESIDENT_PCT : 0;
  if (buyer === "ADDITIONAL" && price >= 40_000) return sliceTax(price, SDLT, SDLT_ADDITIONAL_PCT + nr);
  // First-time buyer relief is not available when the non-resident surcharge applies
  if (buyer === "FIRST_TIME" && !nonResident && price <= SDLT_FTB_MAX) return sliceTax(price, SDLT_FTB);
  return sliceTax(price, SDLT, nr);
}

/** Largest loan-to-value. Lenders that lend to non-UK residents usually want a bigger deposit. */
export const maxLtv = (buyer: Buyer, nonResident: boolean) => (nonResident ? 75 : buyer === "ADDITIONAL" ? 75 : 95);

export const UK_RATES = {
  /** Average five-year fixed rate, all loan-to-values (Moneyfacts, start of December 2026) */
  rate: 5.98,
  twoYear: 5.97,
  maxTermYears: 35,
  asOf: "2026-12-01",
  source: { label: "Moneyfacts UK Mortgage Trends", url: "https://moneyfactscompare.co.uk/news/mortgages/ominous-outlook-for-mortgage-market/" },
  notes: [
    "Rates depend on your deposit: deals at 90% and 95% loan-to-value cost more than the average.",
    "Buy-to-let and non-resident mortgages usually need a 25% deposit and cost more.",
  ],
};

export function ukEstimate({ price, downpaymentPercent, buyer, nonResident, termYears, nation }: {
  price: number; downpaymentPercent: number; buyer: Buyer; nonResident: boolean; termYears: number; nation: Nation;
}) {
  const ltv = maxLtv(buyer, nonResident);
  const down = Math.max(downpaymentPercent, 100 - ltv);
  const loan = price * (1 - down / 100);
  return {
    ltv,
    loan,
    deposit: price - loan,
    rate: UK_RATES.rate,
    monthly: loan > 0 ? monthlyAmortization(loan, UK_RATES.rate, termYears) : 0,
    tax: purchaseTax(price, nation, buyer, nonResident && (nation === "ENGLAND" || nation === "NORTHERN_IRELAND")),
    taxName: TAX_NAME[nation],
  };
}
