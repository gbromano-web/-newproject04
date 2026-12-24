// Saudi mortgage estimate: SAMA loan-to-value caps, banks' advertised rates for
// residents, and the purchase charges. Rates change; the date and source are
// shown next to every estimate. General information, not financial advice.

import { monthlyAmortization } from "../ph/financing";

export type Buyer = "SAUDI" | "RESIDENT" | "NON_RESIDENT";

export const BUYER_LABEL: Record<Buyer, string> = {
  SAUDI: "Saudi citizen",
  RESIDENT: "Resident (Iqama holder)",
  NON_RESIDENT: "Non-resident",
};

/**
 * Highest loan-to-value a bank may offer, in %.
 * SAMA: up to 90% for a Saudi citizen's first home (since January 2018); banks
 * finance other purchases at up to 70% (85% at specialised finance companies).
 * Banks lend to residents, usually with a minimum salary; non-residents
 * generally buy with cash.
 */
export function maxLtv(buyer: Buyer, firstHome: boolean): number {
  if (buyer === "NON_RESIDENT") return 0;
  if (buyer === "SAUDI" && firstHome) return 90;
  return 70;
}

export const SA_RATES = {
  // Advertised home-finance rates for residents, January 2026 (Al Rajhi 4.64% for 25 years, Alawwal 4.55% for 30, SNB 4.4% for 20)
  rate: 4.55,
  range: [4.1, 5.0] as [number, number],
  maxTermYears: 30,
  asOf: "2026-01-07",
  source: { label: "Arab News, 7 January 2026", url: "https://www.arabnews.com/node/2628525" },
  notes: [
    "Saudi home finance is Sharia-compliant (Murabaha or Ijara); the profit rate works like an interest rate here.",
    "Some banks ask non-GCC residents for a minimum monthly salary, for example SAR 19,000.",
  ],
};

/** Real Estate Transaction Tax, % of the price (ZATCA). Who pays it is agreed between buyer and seller. */
export const RETT_PERCENT = 5;
/** Extra fee on non-Saudis' purchases in Riyadh, Jeddah, Makkah and Madinah (Implementing Regulations, July 2026). */
export const NON_SAUDI_FEE_PERCENT = 2;
export const NON_SAUDI_FEE_CITIES = ["Riyadh", "Jeddah", "Makkah", "Madinah"];
/** Real Estate Brokerage Law, Article 14: 2.5% of the price, unless agreed otherwise in writing; paid by whoever signed the brokerage contract */
export const BROKERAGE_PERCENT = 2.5;

export interface SaEstimate {
  ltv: number;
  loan: number;
  downpayment: number;
  monthly: number;
  rate: number;
  rett: number;
  nonSaudiFee: number | null;
  brokerage: number;
}

export function saEstimate(opts: { price: number; downpaymentPercent: number; buyer: Buyer; firstHome: boolean; termYears: number; city?: string }): SaEstimate {
  const ltv = maxLtv(opts.buyer, opts.firstHome);
  const downPct = Math.max(opts.downpaymentPercent, 100 - ltv);
  const loan = opts.price * (1 - downPct / 100);
  const term = Math.min(opts.termYears, SA_RATES.maxTermYears);
  const nonSaudi = opts.buyer !== "SAUDI" && !!opts.city && NON_SAUDI_FEE_CITIES.includes(opts.city);
  return {
    ltv,
    loan,
    downpayment: opts.price - loan,
    monthly: loan > 0 ? monthlyAmortization(loan, SA_RATES.rate, term) : 0,
    rate: SA_RATES.rate,
    rett: (opts.price * RETT_PERCENT) / 100,
    nonSaudiFee: nonSaudi ? (opts.price * NON_SAUDI_FEE_PERCENT) / 100 : null,
    brokerage: (opts.price * BROKERAGE_PERCENT) / 100,
  };
}
