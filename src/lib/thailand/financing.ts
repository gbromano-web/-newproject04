// Thailand: home-finance estimate and purchase costs. General information, not
// advice; every rule and rate is sourced below. Check the rates each quarter and
// the two temporary measures when they end on 30 June 2027.
import { monthlyAmortization } from "../ph/financing";

export type Buyer = "THAI" | "FOREIGN_RESIDENT" | "FOREIGN_ABROAD";
export const BUYER_LABEL: Record<Buyer, string> = {
  THAI: "A Thai citizen",
  FOREIGN_RESIDENT: "A foreigner with a Thai work permit",
  FOREIGN_ABROAD: "A foreigner buying from abroad",
};

/**
 * Loan-to-value. Thai buyers: the Bank of Thailand allows up to 100% for every
 * home-loan contract signed 1 July 2026 to 30 June 2027 (banks still assess
 * income). Foreigners: no rule bars it, but few banks lend, usually to work-permit
 * holders and for condos only, at about 50-70%; buyers from abroad usually pay cash.
 */
export function maxLtv(buyer: Buyer): number {
  if (buyer === "THAI") return 100;
  if (buyer === "FOREIGN_RESIDENT") return 60;
  return 0;
}

export const TH_RATES = {
  /** Effective rate over the whole loan, for Thai buyers (SCB, second-hand homes, 20 years) */
  thai: { rate: 4.5, range: [4.17, 4.87] as [number, number] },
  /** Foreigners who qualify usually pay more */
  foreign: { rate: 6.5, range: [5.5, 8] as [number, number] },
  maxTermYears: { THAI: 30, FOREIGN_RESIDENT: 20, FOREIGN_ABROAD: 0 } as Record<Buyer, number>,
  asOf: "2026-07-03",
  source: { label: "SCB home loan rates", url: "https://www.scb.co.th/en/personal-banking/loans/home-loans/second-hand.html" },
  notes: [
    "Most Thai banks offer a low fixed rate for the first three years, then a floating rate linked to their MRR (about 6.5%); the figure here is the average over the whole loan.",
    "Foreigners usually need a Thai work permit and Thai income, and borrow for a condo within the foreign quota only.",
  ],
};

/** Land Department transfer fee on the appraised value, usually split 50/50 */
export const TRANSFER_FEE_PERCENT = 2;
/** Mortgage registration fee on the loan */
export const MORTGAGE_FEE_PERCENT = 1;
/** Reduced fees (0.01%) for Thai individuals, price and loan up to THB 7M, until 30 June 2027 */
export const REDUCED_FEE = { percent: 0.01, maxPrice: 7_000_000, until: "2027-06-30" };
/** Foreign buyers' funds must arrive from abroad in foreign currency; a Foreign Exchange Transaction form is issued from US$50,000 */
export const FET_USD = 50_000;

// No clock check here (pages are pre-rendered): when the measure ends or is extended,
// update REDUCED_FEE (or set percent to the normal rates) and redeploy.
const reducedApplies = (buyer: Buyer, price: number, loan: number) =>
  buyer === "THAI" && price <= REDUCED_FEE.maxPrice && loan <= REDUCED_FEE.maxPrice;

export function thEstimate({ price, downpaymentPercent, buyer, termYears }: { price: number; downpaymentPercent: number; buyer: Buyer; termYears: number }) {
  const ltv = maxLtv(buyer);
  const down = Math.max(downpaymentPercent, 100 - ltv);
  const loan = ltv === 0 ? 0 : price * (1 - down / 100);
  const rate = buyer === "THAI" ? TH_RATES.thai.rate : TH_RATES.foreign.rate;
  const term = Math.min(termYears, TH_RATES.maxTermYears[buyer] || termYears);
  const reduced = reducedApplies(buyer, price, loan);
  const transferPct = reduced ? REDUCED_FEE.percent : TRANSFER_FEE_PERCENT;
  return {
    ltv,
    loan,
    downpayment: price - loan,
    rate,
    termYears: term,
    monthly: loan > 0 ? monthlyAmortization(loan, rate, term) : 0,
    reduced,
    /** Buyer's half of the transfer fee (appraised value taken as the price) */
    transferShare: (price * transferPct) / 100 / 2,
    transferPct,
    mortgageFee: (loan * (reduced ? REDUCED_FEE.percent : MORTGAGE_FEE_PERCENT)) / 100,
  };
}
