// Malaysian home loans and purchase costs (checked December 2026). General
// estimates only: banks decide margins and rates case by case.
//
// - Margin of financing: Bank Negara Malaysia caps the loan at 70% from a
//   buyer's third housing loan; banks lend up to 90% on the first two. Foreign
//   buyers usually get 60-80%: 70% is used here.
// - Rates: the OPR (and so the Standardised Base Rate) has been 2.75% since July
//   2025, held on 5 November 2026; banks' home loans run about 3.9-4.5%.
// - Stamp duty on the transfer (MOT): 1% of the first RM100,000, 2% to RM500,000,
//   3% to RM1m, 4% above. Foreigners pay a flat 8% on homes for transfers
//   executed from 1 January 2026 (Budget 2026). Malaysians buying a first home up
//   to RM500,000 pay none until 31 December 2027.
// - Stamp duty on the loan agreement: 0.5% of the loan.

export type Buyer = "FIRST_HOME" | "RESIDENT" | "THIRD" | "FOREIGNER";

export const BUYER_LABEL: Record<Buyer, string> = {
  FIRST_HOME: "Malaysian, buying my first home",
  RESIDENT: "Malaysian or PR, first or second housing loan",
  THIRD: "Malaysian or PR, third housing loan or more",
  FOREIGNER: "Foreign buyer",
};

const MOT_BANDS: [number, number][] = [[100_000, 1], [500_000, 2], [1_000_000, 3], [Infinity, 4]];
export const FIRST_HOME_EXEMPT_MAX = 500_000;
export const FOREIGN_MOT_PCT = 8;
export const LOAN_DUTY_PCT = 0.5;

/** Stamp duty on the memorandum of transfer for this buyer. */
export function transferDuty(price: number, buyer: Buyer): number {
  if (buyer === "FOREIGNER") return price * (FOREIGN_MOT_PCT / 100);
  if (buyer === "FIRST_HOME" && price <= FIRST_HOME_EXEMPT_MAX) return 0;
  let duty = 0;
  let from = 0;
  for (const [to, pct] of MOT_BANDS) {
    if (price > from) duty += (Math.min(price, to) - from) * (pct / 100);
    from = to;
  }
  return duty;
}

export const maxMargin = (buyer: Buyer) => (buyer === "THIRD" || buyer === "FOREIGNER" ? 70 : 90);

export const MY_RATES = {
  /** A typical floating home-loan rate (SBR 2.75% plus a bank's spread) */
  rate: 4.2,
  foreignRate: 4.5,
  maxTermYears: 35,
  asOf: "2026-12-01",
  source: { label: "Bank Negara Malaysia, monetary policy decisions", url: "https://www.bnm.gov.my/monetary-stability/mpc-meetings" },
  notes: [
    "Banks decide the margin and rate on your income and debts (DSR); foreign buyers usually get 60% to 80%.",
    "Foreign buyers also need state consent and must pay at least the state's minimum price.",
  ],
};

export function myEstimate({ price, downpaymentPercent, buyer, termYears }: {
  price: number; downpaymentPercent: number; buyer: Buyer; termYears: number;
}) {
  const down = Math.max(downpaymentPercent, 100 - maxMargin(buyer));
  const loan = price * (1 - down / 100);
  const rate = buyer === "FOREIGNER" ? MY_RATES.foreignRate : MY_RATES.rate;
  const r = rate / 100 / 12;
  const n = Math.min(termYears, MY_RATES.maxTermYears) * 12;
  const monthly = loan <= 0 ? 0 : r === 0 ? loan / n : (loan * r) / (1 - (1 + r) ** -n);
  const mot = transferDuty(price, buyer);
  const loanDuty = loan * (LOAN_DUTY_PCT / 100);
  return { down, deposit: price - loan, loan, rate, monthly, mot, loanDuty };
}
