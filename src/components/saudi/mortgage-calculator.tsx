"use client";

import { useState } from "react";
import { Calculator, Info, Send } from "lucide-react";
import clsx from "clsx";
import { formatMoney } from "@/lib/ph/format";
import { BROKERAGE_PERCENT, BUYER_LABEL, NON_SAUDI_FEE_CITIES, NON_SAUDI_FEE_PERCENT, RETT_PERCENT, SA_RATES, maxLtv, saEstimate, type Buyer } from "@/lib/saudi/financing";
import { COMPUTATION_EVENT, type ComputationRequest } from "../ph/amortization-calculator";
import { ConvertedPrice } from "../ph/currency";

const sar = (n: number) => formatMoney(Math.round(n), "SAR", { compact: false });

/**
 * Saudi home-finance estimate with SAMA's loan-to-value caps, banks' advertised
 * rates for residents and the purchase charges (RETT, the non-Saudi fee in the
 * four main cities, the brokerage cap). "Request sample computation" hands the
 * figures to the agent contact form on the page.
 */
export function SaMortgageCalculator({
  price: initialPrice,
  city: initialCity,
  editablePrice = false,
  canRequest = true,
}: {
  price: number;
  city?: string;
  editablePrice?: boolean;
  canRequest?: boolean;
}) {
  const [price, setPrice] = useState(initialPrice);
  const [city, setCity] = useState(initialCity ?? "");
  const [buyer, setBuyer] = useState<Buyer>("RESIDENT");
  const [firstHome, setFirstHome] = useState(true);
  const [down, setDown] = useState(30);
  const [term, setTerm] = useState(25);

  const ltv = maxLtv(buyer, firstHome);
  const minDown = 100 - ltv;
  const downPct = Math.max(down, minDown);
  const e = saEstimate({ price, downpaymentPercent: downPct, buyer, firstHome, termYears: term, city });
  const cash = ltv === 0;

  const request = () => {
    const detail: ComputationRequest = { financingType: "BANK", price, downpaymentPercent: Math.round(downPct), fixingYears: 1, termYears: term, monthly: Math.round(e.monthly), rate: e.rate };
    window.dispatchEvent(new CustomEvent(COMPUTATION_EVENT, { detail }));
    document.getElementById("inquire")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const label = "text-sm font-semibold text-ink";
  const control = "mt-2 h-11 w-full appearance-none rounded-xl bg-mist px-3.5 text-sm font-semibold text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-lagoon-500";
  const row = (k: string, v: string) => <div className="flex justify-between gap-3"><dt className="text-white/70">{k}</dt><dd className="price font-semibold">{v}</dd></div>;

  return (
    <section aria-labelledby="sa-calc-heading" className="overflow-hidden rounded-3xl ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand-50 px-6 py-5">
        <h2 id="sa-calc-heading" className="flex items-center gap-2 text-xl font-bold text-sea-950"><Calculator className="size-5 text-mango-700" /> Home finance estimate</h2>
        <p className="text-sm font-semibold text-sea-900">{cash ? "Usually a cash purchase" : `Up to ${ltv}% financing`}</p>
      </div>

      <div className="grid gap-8 p-6 md:grid-cols-[1fr_0.9fr]">
        <div className="space-y-5">
          {editablePrice && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={label}>Property price (SAR)</span>
                <input type="number" min={0} step={50_000} value={price} onChange={(ev) => setPrice(Math.max(0, Number(ev.target.value)))} className={control} />
              </label>
              <label className="block">
                <span className={label}>City</span>
                <select value={city} onChange={(ev) => setCity(ev.target.value)} className={control}>
                  {NON_SAUDI_FEE_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  <option value="">Another city</option>
                </select>
              </label>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={label}>You are</span>
              <select value={buyer} onChange={(ev) => setBuyer(ev.target.value as Buyer)} className={control}>
                {(Object.keys(BUYER_LABEL) as Buyer[]).map((b) => <option key={b} value={b}>{BUYER_LABEL[b]}</option>)}
              </select>
            </label>
            <label className="block">
              <span className={label}>This home is</span>
              <select value={firstHome ? "1" : "0"} onChange={(ev) => setFirstHome(ev.target.value === "1")} disabled={cash} className={clsx(control, "disabled:opacity-60")}>
                <option value="1">My first home</option>
                <option value="0">A second home or investment</option>
              </select>
            </label>
          </div>
          {!cash && (
            <>
              <label className="block">
                <span className="flex items-baseline justify-between">
                  <span className={label}>Downpayment</span>
                  <span className="price text-sm font-semibold text-sea-900">{downPct}%, {sar(price * (downPct / 100))}</span>
                </span>
                <input type="range" min={minDown} max={70} step={5} value={downPct} onChange={(ev) => setDown(Number(ev.target.value))} className="mt-3 w-full accent-[var(--color-sea-900)]" aria-label="Downpayment percent" />
                <span className="mt-1 block text-xs text-ink-soft">At least {minDown}% for this purchase.</span>
              </label>
              <label className="block">
                <span className={label}>Finance term</span>
                <select value={term} onChange={(ev) => setTerm(Number(ev.target.value))} className={control}>
                  {[10, 15, 20, 25, 30].map((y) => <option key={y} value={y}>{y} years</option>)}
                </select>
              </label>
              <p className="text-xs text-ink-soft">Banks&apos; advertised rates for residents range from {SA_RATES.range[0]}% to {SA_RATES.range[1]}%.</p>
            </>
          )}
        </div>

        <div className="flex flex-col rounded-2xl bg-sea-950 p-6 text-white">
          {cash ? (
            <>
              <p className="text-sm text-white/70">Most Saudi banks lend only to residents</p>
              <p className="mt-2 text-sm leading-relaxed text-white/85">Non-residents usually buy with cash, and only in the zones approved for non-Saudi ownership.</p>
            </>
          ) : (
            <>
              <p className="text-sm text-white/70">Estimated monthly payment</p>
              <p className="price mt-1 text-4xl font-bold">{sar(e.monthly)}</p>
              <ConvertedPrice amount={e.monthly} from="SAR" className="price mt-1 text-sm text-white/60" />
            </>
          )}
          <dl className="mt-5 space-y-2 border-t border-white/15 pt-4 text-sm">
            {!cash && row("Finance amount", sar(e.loan))}
            {!cash && <div className="flex justify-between gap-3"><dt className="text-white/70">Profit rate</dt><dd className="font-semibold">{e.rate}% a year</dd></div>}
            {row(`Real estate transaction tax (${RETT_PERCENT}%)`, sar(e.rett))}
            {e.nonSaudiFee !== null && row(`Non-Saudi fee (${NON_SAUDI_FEE_PERCENT}%)`, sar(e.nonSaudiFee))}
            {row(`Brokerage, if you hire the broker (${BROKERAGE_PERCENT}%)`, sar(e.brokerage))}
          </dl>
          <p className="mt-4 flex gap-2 rounded-xl bg-white/10 p-3 text-xs leading-relaxed text-white/85">
            <Info className="mt-0.5 size-4 shrink-0" />
            Who pays the transaction tax is agreed between buyer and seller. Brokerage is 2.5% unless agreed otherwise in writing. Non-Saudis buy through REGA&apos;s &ldquo;Saudi Properties&rdquo; portal.
          </p>
          {canRequest && !cash && (
            <button onClick={request} className="mt-5 flex items-center justify-center gap-2 rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">
              <Send className="size-4" /> Request sample computation
            </button>
          )}
        </div>
      </div>

      <p className="border-t border-line px-6 py-4 text-xs leading-relaxed text-ink-soft">
        Estimate only, not a finance offer. Financing limits follow the Saudi Central Bank&apos;s (SAMA) loan-to-value caps: up to 90% for a Saudi citizen&apos;s first home, 70% at banks otherwise; banks may lend less. {SA_RATES.notes.join(" ")} The non-Saudi fee applies to non-Saudis&apos; purchases in Riyadh, Jeddah, Makkah and Madinah. Rates as of {SA_RATES.asOf}, from{" "}
        <a href={SA_RATES.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sea-900">{SA_RATES.source.label}</a>.
      </p>
    </section>
  );
}
