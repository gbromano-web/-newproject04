"use client";

import { useState } from "react";
import { Calculator, Info, Send } from "lucide-react";
import clsx from "clsx";
import { formatMoney } from "@/lib/ph/format";
import { BUYER_LABEL, FET_USD, MORTGAGE_FEE_PERCENT, REDUCED_FEE, TH_RATES, TRANSFER_FEE_PERCENT, maxLtv, thEstimate, type Buyer } from "@/lib/thailand/financing";
import { COMPUTATION_EVENT, type ComputationRequest } from "../ph/amortization-calculator";
import { ConvertedPrice } from "../ph/currency";

const baht = (n: number) => formatMoney(Math.round(n), "THB", { compact: false });

/**
 * Thai home-loan estimate: the Bank of Thailand's temporary 100% loan-to-value
 * for Thai buyers, what foreigners can usually borrow, banks' rates, and the
 * buyer's share of the transfer and mortgage fees (with the reduced 0.01% for
 * Thai buyers up to THB 7M). "Request sample computation" fills the agent form.
 */
export function ThMortgageCalculator({
  price: initialPrice,
  editablePrice = false,
  canRequest = true,
}: {
  price: number;
  editablePrice?: boolean;
  canRequest?: boolean;
}) {
  const [price, setPrice] = useState(initialPrice);
  const [buyer, setBuyer] = useState<Buyer>("FOREIGN_RESIDENT");
  const [down, setDown] = useState(40);
  const [term, setTerm] = useState(20);

  const ltv = maxLtv(buyer);
  const minDown = 100 - ltv;
  const downPct = Math.max(down, minDown);
  const maxTerm = TH_RATES.maxTermYears[buyer] || 30;
  const e = thEstimate({ price, downpaymentPercent: downPct, buyer, termYears: Math.min(term, maxTerm) });
  const cash = ltv === 0;
  const range = buyer === "THAI" ? TH_RATES.thai.range : TH_RATES.foreign.range;

  const request = () => {
    const detail: ComputationRequest = { financingType: "BANK", price, downpaymentPercent: Math.round(downPct), fixingYears: 3, termYears: e.termYears, monthly: Math.round(e.monthly), rate: e.rate };
    window.dispatchEvent(new CustomEvent(COMPUTATION_EVENT, { detail }));
    document.getElementById("inquire")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const label = "text-sm font-semibold text-ink";
  const control = "mt-2 h-11 w-full appearance-none rounded-xl bg-mist px-3.5 text-sm font-semibold text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-lagoon-500";
  const row = (k: string, v: string) => <div className="flex justify-between gap-3"><dt className="text-white/70">{k}</dt><dd className="price font-semibold">{v}</dd></div>;

  return (
    <section aria-labelledby="th-calc-heading" className="overflow-hidden rounded-3xl ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand-50 px-6 py-5">
        <h2 id="th-calc-heading" className="flex items-center gap-2 text-xl font-bold text-sea-950"><Calculator className="size-5 text-mango-700" /> Home loan estimate</h2>
        <p className="text-sm font-semibold text-sea-900">{cash ? "Usually a cash purchase" : `Up to ${ltv}% financing`}</p>
      </div>

      <div className="grid gap-8 p-6 md:grid-cols-[1fr_0.9fr]">
        <div className="space-y-5">
          {editablePrice && (
            <label className="block">
              <span className={label}>Property price (THB)</span>
              <input type="number" min={0} step={100_000} value={price} onChange={(ev) => setPrice(Math.max(0, Number(ev.target.value)))} className={control} />
            </label>
          )}
          <label className="block">
            <span className={label}>You are</span>
            <select value={buyer} onChange={(ev) => setBuyer(ev.target.value as Buyer)} className={control}>
              {(Object.keys(BUYER_LABEL) as Buyer[]).map((b) => <option key={b} value={b}>{BUYER_LABEL[b]}</option>)}
            </select>
          </label>
          {!cash && (
            <>
              <label className="block">
                <span className="flex items-baseline justify-between">
                  <span className={label}>Downpayment</span>
                  <span className="price text-sm font-semibold text-sea-900">{downPct}%, {baht(price * (downPct / 100))}</span>
                </span>
                <input type="range" min={minDown} max={80} step={5} value={downPct} onChange={(ev) => setDown(Number(ev.target.value))} className="mt-3 w-full accent-[var(--color-sea-900)]" aria-label="Downpayment percent" />
                <span className="mt-1 block text-xs text-ink-soft">{minDown === 0 ? "Banks may lend the full price for now; most still ask for some downpayment." : `At least ${minDown}% for this buyer.`}</span>
              </label>
              <label className="block">
                <span className={label}>Loan term</span>
                <select value={Math.min(term, maxTerm)} onChange={(ev) => setTerm(Number(ev.target.value))} className={control}>
                  {[10, 15, 20, 25, 30].filter((y) => y <= maxTerm).map((y) => <option key={y} value={y}>{y} years</option>)}
                </select>
              </label>
              <p className="text-xs text-ink-soft">Average rates over the loan: about {range[0]}% to {range[1]}%.</p>
            </>
          )}
        </div>

        <div className="flex flex-col rounded-2xl bg-sea-950 p-6 text-white">
          {cash ? (
            <>
              <p className="text-sm text-white/70">Few Thai banks lend to buyers abroad</p>
              <p className="mt-2 text-sm leading-relaxed text-white/85">Most foreigners buying from abroad pay cash for a condo within the foreign quota. Some pay the developer in instalments during construction.</p>
            </>
          ) : (
            <>
              <p className="text-sm text-white/70">Estimated monthly payment</p>
              <p className="price mt-1 text-4xl font-bold">{baht(e.monthly)}</p>
              <ConvertedPrice amount={e.monthly} from="THB" className="price mt-1 text-sm text-white/60" />
            </>
          )}
          <dl className="mt-5 space-y-2 border-t border-white/15 pt-4 text-sm">
            {!cash && row("Loan amount", baht(e.loan))}
            {!cash && <div className="flex justify-between gap-3"><dt className="text-white/70">Interest rate</dt><dd className="font-semibold">about {e.rate}% a year</dd></div>}
            {row(`Your half of the transfer fee (${e.transferPct}%)`, baht(e.transferShare))}
            {!cash && row(`Mortgage registration (${e.reduced ? REDUCED_FEE.percent : MORTGAGE_FEE_PERCENT}%)`, baht(e.mortgageFee))}
          </dl>
          <p className="mt-4 flex gap-2 rounded-xl bg-white/10 p-3 text-xs leading-relaxed text-white/85">
            <Info className="mt-0.5 size-4 shrink-0" />
            {buyer === "THAI"
              ? e.reduced
                ? "Thai buyers pay reduced fees of 0.01% on homes up to THB 7 million until 30 June 2027."
                : "The reduced 0.01% fees apply only to homes and loans up to THB 7 million."
              : `Foreign buyers must bring the money from abroad in a foreign currency; from US$${FET_USD.toLocaleString("en-US")} the bank issues a Foreign Exchange Transaction form, needed to register the condo.`}
          </p>
          {canRequest && !cash && (
            <button onClick={request} className={clsx("mt-5 flex items-center justify-center gap-2 rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400")}>
              <Send className="size-4" /> Request sample computation
            </button>
          )}
        </div>
      </div>

      <p className="border-t border-line px-6 py-4 text-xs leading-relaxed text-ink-soft">
        Estimate only, not a loan offer. The transfer fee is {TRANSFER_FEE_PERCENT}% of the Land Department&apos;s appraised value (the price is used here) and is usually split between buyer and seller; the seller also pays specific business tax (3.3%) or stamp duty (0.5%) and withholding tax. {TH_RATES.notes.join(" ")} Rates as of {TH_RATES.asOf}, from{" "}
        <a href={TH_RATES.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sea-900">{TH_RATES.source.label}</a>.
      </p>
    </section>
  );
}
