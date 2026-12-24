import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { RememberMarket } from "@/components/market-nav";
import { Flag } from "@/components/flags";
import { MARKETS, type CountryCode } from "@/lib/markets";
import { LAUNCH_OFFER, PLAN_CURRENCY, SHARED_PLANS, TRIAL, VAT, planPrice } from "@/lib/plans";

/** The price list shared with the CRM: one plan for listings on this site and the CRM behind them. */
export function SharedPricing({ country }: { country: CountryCode }) {
  const ae = country === "AE";
  const other: CountryCode = ae ? "PH" : "AE";
  const licence = ae ? "broker registration (BRN) with the emirate's regulator" : "PRC licence or DHSUD accreditation";
  const pro = SHARED_PLANS.find((p) => p.id === "pro")!;

  const faq: [string, string][] = [
    ["Who can join?", `Licensed professionals only. When you sign up we check your ${licence} before your listings go live, so buyers can trust every number they see.`],
    [
      "What does a plan cover?",
      "Your listings on this site and the CRM where you manage them. You sign in to both with the same account, publish a listing once, and every inquiry arrives in the CRM with the listing it is about.",
    ],
    [
      `What happens after the ${TRIAL.days} days?`,
      "You choose Pro or Business to go on working in the CRM. Until you do, you can read and download everything there, but not change it. Nothing is deleted, no card is asked for before, and inquiries still reach you.",
    ],
    [
      "How are people and listings counted?",
      `The free trial covers up to ${TRIAL.people} people, who share ${TRIAL.listings} live listings. After that you pay for each person, and their listings add up: a team of 4 on Pro (${planPrice(pro.price[country] * 4)} a month) can have ${pro.listings * 4} live listings between them.`,
    ],
    [
      "What does the launch offer include?",
      `Every verified agent can have ${pro.listings} live listings on this site free until ${LAUNCH_OFFER.label}, also after the trial of the CRM. No card is needed. We email you at least 30 days before it ends.`,
    ],
    ["I already have a paid plan. What happens to it?", "It continues at the price you pay now. You can manage it on your Plan and billing page, and move to a new plan whenever you like."],
    ["Can I change or cancel my plan?", "Yes. Plans are monthly with no long contract. If you cancel, your plan continues until the end of the month you paid for."],
    [
      "What currency are plans in, and is VAT included?",
      `Plans are priced and charged in US dollars, before VAT. Where it applies, ${ae ? "UAE VAT of 5%" : "Philippine VAT of 12%"} is added to the invoice. If your card is in ${ae ? "dirhams" : "pesos"}, your bank converts the amount and may add its own fee.`,
    ],
  ];

  return (
    <div className="bg-mist/50">
      <RememberMarket code={country} />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-sea-900 ring-1 ring-line">
            <Flag code={country} className="h-3.5 w-5" /> {MARKETS[country].name}
          </p>
          <h1 className="mt-5 text-3xl font-bold leading-tight tracking-[-0.02em] text-sea-950 sm:text-[44px]">One plan for your listings and your CRM</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">
            Publish where buyers {ae ? "in the UAE and abroad" : "in the Philippines and abroad"} search, and follow up every inquiry until the deal is done.
          </p>
          <p className="mt-4 text-[17px] font-semibold text-sea-950">Try everything free for {TRIAL.days} days, no card needed. Then choose your plan.</p>
          <Link href={other === "PH" ? "/pricing" : "/uae/pricing"} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sea-900 hover:text-lagoon-700">
            <Flag code={other} className="h-3 w-4" /> Prices for {MARKETS[other].name} <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <p className="mx-auto mt-10 flex max-w-3xl items-start gap-3 rounded-2xl bg-lagoon-50 px-5 py-4 text-sm text-lagoon-800 ring-1 ring-lagoon-600/20">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-lagoon-600" />
          <span>
            <span className="font-semibold">Launch offer:</span> every verified agent can have <span className="font-semibold">{pro.listings} live listings free until {LAUNCH_OFFER.label}</span>. No card needed.
          </span>
        </p>

        <ul className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2" aria-label="Plans">
          {SHARED_PLANS.map((p) => (
            <li key={p.id} className={clsx("flex flex-col rounded-3xl bg-white p-7 ring-1", p.highlight ? "shadow-lg ring-2 ring-sea-900" : "ring-line")}>
              <h2 className="text-xl font-bold text-sea-950">{p.name}</h2>
              <p className="mt-1 text-sm text-ink-soft">{p.tagline}</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="price text-4xl font-bold tracking-[-0.03em] text-sea-950">{planPrice(p.price[country])}</span>
                <span className="text-sm text-ink-soft">per person a month</span>
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-ink">
                {[`${p.listings} live listings per person`, ...p.includes].map((text, i) => (
                  <li key={text} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-lagoon-600" /><span className={clsx(i === 0 && "font-semibold")}>{text}</span></li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <a href={p.cta.href} className={clsx("block rounded-full px-5 py-3 text-center text-sm font-semibold", p.highlight ? "bg-sea-900 text-white hover:bg-sea-800" : "text-sea-900 ring-1 ring-line hover:bg-mist")}>
                  {p.cta.label}
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-center text-sm text-ink-soft">Prices in {PLAN_CURRENCY.label}, before VAT ({VAT[country]}% where it applies).</p>

        <section className="mx-auto mt-16 max-w-3xl" aria-labelledby="faq-h">
          <h2 id="faq-h" className="text-2xl font-bold text-sea-950">Questions</h2>
          <div className="mt-6 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
            {faq.map(([q, a]) => (
              <details key={q} className="group px-6 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-sea-950">
                  {q}
                  <span className="text-xl leading-none text-ink-soft transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
