"use client";

import { useState } from "react";
import { Calculator, Info, Send } from "lucide-react";
import { formatMoney } from "@/lib/ph/format";
import { BUYER_LABEL, SDLT_FTB_MAX, UK_RATES, maxLtv, ukEstimate, type Buyer } from "@/lib/uk/financing";
import { nationOf, type Nation } from "@/lib/uk/locations";
import { COMPUTATION_EVENT, type ComputationRequest } from "../ph/amortization-calculator";
import { ConvertedPrice } from "../ph/currency";

const pounds = (n: number) => formatMoney(Math.round(n), "GBP", { compact: false });
const NATIONS: [Nation, string][] = [["ENGLAND", "England"], ["SCOTLAND", "Scotland"], ["WALES", "Wales"], ["NORTHERN_IRELAND", "Northern Ireland"]];

/**
 * UK mortgage estimate: the deposit lenders usually ask (5% for most home
 * buyers, 25% for buy-to-let, second homes and buyers living abroad), the
 * monthly repayment at the average five-year fixed rate, and the purchase tax
 * of the nation the property is in: Stamp Duty Land Tax (England and Northern
 * Ireland), LBTT (Scotland) or Land Transaction Tax (Wales).
 */
export function UkMortgageCalculator({
  price: initialPrice,
  city,
  editablePrice = false,
  canRequest = true,
}: {
  price: number;
  /** The listing's city, to pick the nation and its tax */
  city?: string;
  editablePrice?: boolean;
  canRequest?: boolean;
}) {
  const [price, setPrice] = useState(initialPrice);
  const [nation, setNation] = useState<Nation>(city ? nationOf(city) : "ENGLAND");
  const [buyer, setBuyer] = useState<Buyer>("MOVER");
  const [nonResident, setNonResident] = useState(false);
  const [down, setDown] = useState(10);
  const [term, setTerm] = useState(25);

  const ltv = maxLtv(buyer, nonResident);
  const minDown = 100 - ltv;
  const downPct = Math.max(down, minDown);
  const e = ukEstimate({ price, downpaymentPercent: downPct, buyer, nonResident, termYears: term, nation });
  const surcharge = nonResident && (nation === "ENGLAND" || nation === "NORTHERN_IRELAND");

  const request = () => {
    const detail: ComputationRequest = { financingType: "BANK", price, downpaymentPercent: Math.round(downPct), fixingYears: 5, termYears: term, monthly: Math.round(e.monthly), rate: e.rate };
    window.dispatchEvent(new CustomEvent(COMPUTATION_EVENT, { detail }));
    document.getElementById("inquire")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const label = "text-sm font-semibold text-ink";
  const control = "mt-2 h-11 w-full appearance-none rounded-xl bg-mist px-3.5 text-sm font-semibold text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-lagoon-500";
  const row = (k: string, v: string) => <div className="flex justify-between gap-3"><dt className="text-white/70">{k}</dt><dd className="price font-semibold">{v}</dd></div>;

  const note =
    nation === "SCOTLAND"
      ? buyer === "ADDITIONAL" ? "Includes the 8% Additional Dwelling Supplement on the whole price." : "Scotland has no surcharge for buyers living abroad."
      : nation === "WALES"
        ? buyer === "ADDITIONAL" ? "Uses the higher rates of Land Transaction Tax for additional homes." : "Wales has no first-time buyer relief or surcharge for buyers living abroad."
        : surcharge
          ? "Includes the 2% surcharge for buyers who have not lived in the UK for 183 days of the last year."
          : buyer === "FIRST_TIME" && price > SDLT_FTB_MAX
            ? "First-time buyer relief applies only up to £500,000, so standard rates are shown."
            : buyer === "ADDITIONAL" ? "Includes the 5% surcharge on additional homes." : "Standard rates of Stamp Duty Land Tax.";

  return (
    <section aria-labelledby="uk-calc-heading" className="overflow-hidden rounded-3xl ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand-50 px-6 py-5">
        <h2 id="uk-calc-heading" className="flex items-center gap-2 text-xl font-bold text-sea-950"><Calculator className="size-5 text-mango-700" /> Mortgage and {e.taxName.split(" (")[0]}</h2>
        <p className="text-sm font-semibold text-sea-900">Up to {ltv}% loan to value</p>
      </div>

      <div className="grid gap-8 p-6 md:grid-cols-[1fr_0.9fr]">
        <div className="space-y-5">
          {editablePrice && (
            <label className="block">
              <span className={label}>Property price (£)</span>
              <input type="number" min={0} step={5_000} value={price} onChange={(ev) => setPrice(Math.max(0, Number(ev.target.value)))} className={control} />
            </label>
          )}
          {!city && (
            <label className="block">
              <span className={label}>Where is the property?</span>
              <select value={nation} onChange={(ev) => setNation(ev.target.value as Nation)} className={control}>
                {NATIONS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
          )}
          <label className="block">
            <span className={label}>You are</span>
            <select value={buyer} onChange={(ev) => setBuyer(ev.target.value as Buyer)} className={control}>
              {(Object.keys(BUYER_LABEL) as Buyer[]).map((b) => <option key={b} value={b}>{BUYER_LABEL[b]}</option>)}
            </select>
          </label>
          <label className="flex items-start gap-2.5 text-sm text-ink">
            <input type="checkbox" checked={nonResident} onChange={(ev) => setNonResident(ev.target.checked)} className="mt-0.5 size-4 accent-[var(--color-sea-900)]" />
            I have not lived in the UK for 183 days in the last 12 months
          </label>
          <label className="block">
            <span className="flex items-baseline justify-between">
              <span className={label}>Deposit</span>
              <span className="price text-sm font-semibold text-sea-900">{downPct}%, {pounds(price * (downPct / 100))}</span>
            </span>
            <input type="range" min={minDown} max={80} step={5} value={downPct} onChange={(ev) => setDown(Number(ev.target.value))} className="mt-3 w-full accent-[var(--color-sea-900)]" aria-label="Deposit percent" />
            <span className="mt-1 block text-xs text-ink-soft">Lenders usually ask at least {minDown}%; a bigger deposit gets better rates.</span>
          </label>
          <label className="block">
            <span className={label}>Mortgage term</span>
            <select value={term} onChange={(ev) => setTerm(Number(ev.target.value))} className={control}>
              {[15, 20, 25, 30, 35].map((y) => <option key={y} value={y}>{y} years</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-col rounded-2xl bg-sea-950 p-6 text-white">
          <p className="text-sm text-white/70">Estimated monthly repayment</p>
          <p className="price mt-1 text-4xl font-bold">{pounds(e.monthly)}</p>
          <ConvertedPrice amount={e.monthly} from="GBP" className="price mt-1 text-sm text-white/60" />
          <dl className="mt-5 space-y-2 border-t border-white/15 pt-4 text-sm">
            {row("Mortgage", pounds(e.loan))}
            <div className="flex justify-between gap-3"><dt className="text-white/70">Interest rate</dt><dd className="font-semibold">about {e.rate}% (5-year fix)</dd></div>
            {row(e.taxName, pounds(e.tax))}
            {row("Cash needed (deposit and tax)", pounds(e.deposit + e.tax))}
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
        Estimate only, not mortgage advice or a tax calculation. Legal fees, surveys and lender fees are extra. {UK_RATES.notes.join(" ")} Average rates as of {UK_RATES.asOf}, from{" "}
        <a href={UK_RATES.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-sea-900">{UK_RATES.source.label}</a>.
      </p>
    </section>
  );
}
