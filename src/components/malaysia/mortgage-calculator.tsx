"use client";

import { useState } from "react";
import { Calculator, Info, Send } from "lucide-react";
import { formatMoney } from "@/lib/ph/format";
import { BUYER_LABEL, FIRST_HOME_EXEMPT_MAX, FOREIGN_MOT_PCT, LOAN_DUTY_PCT, MY_RATES, maxMargin, myEstimate, type Buyer } from "@/lib/malaysia/financing";
import { FOREIGN_MIN, foreignMinKey } from "@/lib/malaysia/locations";
import { COMPUTATION_EVENT, type ComputationRequest } from "../ph/amortization-calculator";
import { ConvertedPrice } from "../ph/currency";

const rm = (n: number) => formatMoney(Math.round(n), "MYR", { compact: false });

/**
 * Malaysian home loan estimate: the margin banks may lend (90% on a first or
 * second housing loan, 70% from the third and usually for foreigners), the
 * monthly repayment at a typical floating rate, and the stamp duty on the
 * transfer and on the loan agreement.
 */
export function MyMortgageCalculator({
  price: initialPrice,
  state,
  city,
  landed = false,
  editablePrice = false,
  canRequest = true,
}: {
  price: number;
  /** The listing's state and city, for the foreign-buyer minimum where known */
  state?: string;
  city?: string;
  landed?: boolean;
  editablePrice?: boolean;
  canRequest?: boolean;
}) {
  const [price, setPrice] = useState(initialPrice);
  const [buyer, setBuyer] = useState<Buyer>("RESIDENT");
  const [down, setDown] = useState(10);
  const [term, setTerm] = useState(35);

  const minDown = 100 - maxMargin(buyer);
  const downPct = Math.max(down, minDown);
  const e = myEstimate({ price, downpaymentPercent: downPct, buyer, termYears: term });
  const minKey = state ? foreignMinKey(state, city) : null;
  const foreignMin = minKey ? FOREIGN_MIN[minKey][landed ? "landed" : "strata"] : null;

  const request = () => {
    const detail: ComputationRequest = { financingType: "BANK", price, downpaymentPercent: Math.round(downPct), fixingYears: 0, termYears: term, monthly: Math.round(e.monthly), rate: e.rate };
    window.dispatchEvent(new CustomEvent(COMPUTATION_EVENT, { detail }));
    document.getElementById("inquire")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const label = "text-sm font-semibold text-ink";
  const control = "mt-2 h-11 w-full appearance-none rounded-xl bg-mist px-3.5 text-sm font-semibold text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-lagoon-500";
  const row = (k: string, v: string) => <div className="flex justify-between gap-3"><dt className="text-white/70">{k}</dt><dd className="price font-semibold">{v}</dd></div>;

  const note =
    buyer === "FOREIGNER"
      ? foreignMin !== null
        ? price < foreignMin
          ? `Below the minimum price for foreign buyers in ${minKey} (${rm(foreignMin)}): a foreigner can't buy this home.`
          : `Foreign buyers pay a flat ${FOREIGN_MOT_PCT}% stamp duty on the transfer and need state consent. The minimum price for foreigners in ${minKey} is ${rm(foreignMin)}.`
        : `Foreign buyers pay a flat ${FOREIGN_MOT_PCT}% stamp duty on the transfer, need state consent, and must pay at least the state's minimum price for foreigners: check it with the agent.`
      : buyer === "FIRST_HOME"
        ? price <= FIRST_HOME_EXEMPT_MAX
          ? "First homes up to RM500,000 bought by Malaysians pay no stamp duty on the transfer until 31 December 2027."
          : "The first-home exemption covers homes up to RM500,000, so the standard rates are shown."
        : buyer === "THIRD"
          ? "Bank Negara caps the loan at 70% from your third housing loan."
          : "Standard stamp duty: 1% to 4% of the price, in bands.";

  return (
    <section aria-labelledby="my-calc-heading" className="overflow-hidden rounded-3xl ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand-50 px-6 py-5">
        <h2 id="my-calc-heading" className="flex items-center gap-2 text-xl font-bold text-sea-950"><Calculator className="size-5 text-mango-700" /> Home loan and stamp duty</h2>
        <p className="text-sm font-semibold text-sea-900">Up to {maxMargin(buyer)}% margin of financing</p>
      </div>

      <div className="grid gap-8 p-6 md:grid-cols-[1fr_0.9fr]">
        <div className="space-y-5">
          {editablePrice && (
            <label className="block">
              <span className={label}>Property price (RM)</span>
              <input type="number" min={0} step={10_000} value={price} onChange={(ev) => setPrice(Math.max(0, Number(ev.target.value)))} className={control} />
            </label>
          )}
          <label className="block">
            <span className={label}>You are</span>
            <select value={buyer} onChange={(ev) => setBuyer(ev.target.value as Buyer)} className={control}>
              {(Object.keys(BUYER_LABEL) as Buyer[]).map((b) => <option key={b} value={b}>{BUYER_LABEL[b]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="flex items-baseline justify-between">
              <span className={label}>Down payment</span>
              <span className="price text-sm font-semibold text-sea-900">{downPct}%, {rm(price * (downPct / 100))}</span>
            </span>
            <input type="range" min={minDown} max={80} step={5} value={downPct} onChange={(ev) => setDown(Number(ev.target.value))} className="mt-3 w-full accent-[var(--color-sea-900)]" aria-label="Down payment percent" />
            <span className="mt-1 block text-xs text-ink-soft">At least {minDown}% for this buyer.</span>
          </label>
          <label className="block">
            <span className={label}>Loan tenure</span>
            <select value={term} onChange={(ev) => setTerm(Number(ev.target.value))} className={control}>
              {[15, 20, 25, 30, 35].map((y) => <option key={y} value={y}>{y} years</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-col rounded-2xl bg-sea-950 p-6 text-white">
          <p className="text-sm text-white/70">Estimated monthly instalment</p>
          <p className="price mt-1 text-4xl font-bold">{rm(e.monthly)}</p>
          <ConvertedPrice amount={e.monthly} from="MYR" className="price mt-1 text-sm text-white/60" />
          <dl className="mt-5 space-y-2 border-t border-white/15 pt-4 text-sm">
            {row("Loan", rm(e.loan))}
            <div className="flex justify-between gap-3"><dt className="text-white/70">Interest rate</dt><dd className="font-semibold">about {e.rate}% (floating)</dd></div>
            {row("Stamp duty on the transfer", rm(e.mot))}
            {row(`Stamp duty on the loan (${LOAN_DUTY_PCT}%)`, rm(e.loanDuty))}
            {row("Cash needed (down payment and duty)", rm(e.deposit + e.mot + e.loanDuty))}
          </dl>
          <p className="mt-4 flex gap-2 rounded-xl bg-white/10 p-3 text-xs leading-relaxed text-white/85">
            <Info className="mt-0.5 size-4 shrink-0" />
            {note}
          </p>
          {canRequest && (
            <button onClick={request} className="mt-5 flex items-center justify-center gap-2 rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">
              <Send className="size-4" /> Request sample computation
            </button>
          )}
        </div>
      </div>

      <p className="border-t border-line px-6 py-4 text-xs leading-relaxed text-ink-soft">
        Estimate only, not financial advice. Legal fees, valuation and the state levy some states charge foreigners are extra. {MY_RATES.notes.join(" ")} Rates as of {MY_RATES.asOf}; policy rate from{" "}
        <a href={MY_RATES.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sea-900">{MY_RATES.source.label}</a>.
      </p>
    </section>
  );
}
