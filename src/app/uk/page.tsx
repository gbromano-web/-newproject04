import type { Metadata } from "next";
import { CURRENCIES } from "@/lib/ph/currency";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, Calculator, FileCheck2, Globe2, KeyRound, Landmark, MapPinned, ReceiptText, ShieldCheck, UserRoundCheck } from "lucide-react";
import { ListingsSkeleton } from "@/components/ph/latest-listings";
import { LatestListings } from "@/components/ph/latest-listings-cache";
import { PhSearchBox } from "@/components/ph/ph-search-box";
import { ScenePhoto } from "@/components/ph/scene-photo";
import type { SceneKey } from "@/components/ph/scenes";
import type { PhotoKey } from "@/lib/ph/photos";
import { ScenicHero, type HeroSlide } from "@/components/ph/scenic-hero";
import { locationsFor } from "@/lib/ph/locations";
import { UK_LIVE } from "@/lib/markets";

export const metadata: Metadata = !UK_LIVE
  ? { title: "United Kingdom: coming soon", robots: { index: false, follow: true }, alternates: { canonical: "/uk" } }
  : {
  title: "Flats and houses for sale and to rent in the UK",
  description:
    "Search flats and houses for sale and to rent in London, Manchester, Edinburgh and across the UK, with council tax, tenure and EPC on every listing and prices in pounds and your currency.",
  alternates: { canonical: "/uk" },
};

const SLIDES: HeroSlide[] = [
  { photo: "londonSouthwarkSunrise", scene: "skyline", place: "The Thames from Southwark Bridge, London", note: "Flats and houses from Kensington to Canary Wharf" },
  { photo: "edinburghCaltonHill", scene: "domes", place: "Calton Hill, Edinburgh", note: "Georgian New Town flats and homes in Leith and Stockbridge" },
  { photo: "bristolCliftonBridge", scene: "mountains", place: "Clifton Suspension Bridge, Bristol", note: "Homes in Manchester, Bristol, Cardiff, Glasgow and beyond" },
];

const POPULAR = ["Kensington and Chelsea", "Tower Hamlets", "Islington", "Salford Quays", "New Town", "Clifton"];

const CITIES: { name: string; photo?: PhotoKey; scene: SceneKey; line: string; span?: string }[] = [
  { name: "London", photo: "londonEyeDusk", scene: "skyline", line: "From Kensington mansion flats to new towers in Canary Wharf", span: "md:col-span-2 md:row-span-2" },
  { name: "Edinburgh", photo: "edinburghCastle", scene: "domes", line: "New Town flats, Leith by the water", span: "md:col-span-2" },
  { name: "Manchester", photo: "manchesterCastlefield", scene: "skyline", line: "Warehouse lofts and city-centre towers" },
  { name: "Bristol", photo: "bristolCliftonBridge", scene: "mountains", line: "Clifton terraces and the harbourside" },
  { name: "Liverpool", photo: "liverpoolLiverBuilding", scene: "skyline", line: "Waterfront flats by the Mersey" },
  { name: "Glasgow", photo: "glasgowClyde", scene: "skyline", line: "West End tenements and Merchant City" },
  { name: "Cardiff", photo: "cardiffBay", scene: "lagoon", line: "New homes around Cardiff Bay" },
  { name: "Birmingham", scene: "skyline", line: "City-centre flats and leafy Edgbaston" },
];

const TRUST = [
  { icon: UserRoundCheck, title: "Checked agents", body: "Every agent's redress scheme membership (The Property Ombudsman or Property Redress) is checked before their listings go live." },
  { icon: FileCheck2, title: "The facts up front", body: "Council tax band, tenure, lease length and EPC rating on every listing; the deposit on every letting." },
  { icon: Globe2, title: "Your currency, beside the pound", body: `Price estimates in ${CURRENCIES.length - 1} currencies, from US dollars to dirhams.` },
  { icon: MapPinned, title: "All four nations", body: "England, Scotland, Wales and Northern Ireland, with the right purchase tax for each." },
];

// Verified against the sources linked in the section (December 2026). General information, not legal or tax advice.
const BUYING_FACTS = [
  {
    icon: KeyRound,
    title: "Anyone can buy",
    body: "There are no limits on foreign buyers in the UK: you can own a freehold house or a leasehold flat in your own name. Check the tenure: with a leasehold, the years left on the lease, the service charge and the ground rent matter.",
  },
  {
    icon: ReceiptText,
    title: "Tax on the purchase",
    body: "Stamp Duty Land Tax in England and Northern Ireland, LBTT in Scotland and Land Transaction Tax in Wales. Extra rates apply to second homes and buy-to-let, and in England and Northern Ireland a 2% surcharge applies to buyers who don't live in the UK.",
  },
  {
    icon: Calculator,
    title: "Mortgages",
    body: "Lenders usually ask a deposit of 5% to 10% from people buying a home to live in, and 25% or more for buy-to-let, second homes and buyers living abroad. Average fixed rates were just under 6% in December 2026.",
  },
  {
    icon: ShieldCheck,
    title: "Renting",
    body: "In England, from 1 May 2026, tenancies roll month to month, a rent must be advertised and agents may not take bids above it, and no more than a month's rent can be asked in advance. Deposits are capped at five weeks' rent.",
  },
];

function SectionHeading({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-[28px] font-bold leading-tight text-sea-950 sm:text-4xl">{title}</h2>
        {body && <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">{body}</p>}
      </div>
      {action}
    </div>
  );
}

const textLink = "group inline-flex items-center gap-1.5 text-sm font-semibold text-sea-900 hover:text-lagoon-700";
const source = "underline underline-offset-2 hover:text-white/80";

export default function UkHomePage() {
  if (!UK_LIVE) return <ComingSoon />; // switched on with NEXT_PUBLIC_UK_LIVE=1 (src/lib/markets.ts)
  const flat = locationsFor("GB");
  const popular = POPULAR.map((name) => flat.find((l) => l.name === name)!).map((l) => ({ key: l.key, label: l.aliases[0] ?? l.name }));

  return (
    <>
      <ScenicHero slides={SLIDES} label="UK cities">
        <h1 className="mx-auto max-w-4xl text-center text-[42px] font-bold leading-[1.04] text-white [text-shadow:0_2px_24px_rgba(7,29,43,.45)] sm:text-6xl lg:text-[76px]">
          Find your home in the UK
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-center text-[17px] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(7,29,43,.5)] sm:text-lg">
          Flats and houses for sale and to rent from checked agents, in London, Manchester, Edinburgh and across the UK. Prices in pounds, with your own currency alongside.
        </p>
        <div className="mt-10">
          <PhSearchBox popular={popular} country="GB" />
        </div>
      </ScenicHero>

      <section className="border-b border-line bg-white">
        <ul className="mx-auto grid max-w-7xl gap-x-8 gap-y-6 px-4 py-9 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lagoon-50 text-lagoon-700"><Icon className="size-5" /></span>
              <div>
                <p className="text-[15px] font-semibold text-sea-950">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <SectionHeading
          title="Where to live in the UK"
          body="From London's boroughs to the cities of the north, Scotland and Wales."
          action={<Link href="/uk/search" className={textLink}>All listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <div className="mt-9 grid auto-rows-[220px] gap-4 md:grid-cols-4">
          {CITIES.map((c) => (
            <Link key={c.name} href={`/uk/search?location=${encodeURIComponent(c.name)}`} className={`group relative isolate overflow-hidden rounded-2xl ${c.span ?? ""}`}>
              <div className="absolute inset-0 -z-10 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
                <ScenePhoto photo={c.photo} scene={c.scene} uid={`city-${c.name.replace(/\s+/g, "-").toLowerCase()}`} sizes={c.span ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 100vw"} />
              </div>
              <div className="grain absolute inset-0 -z-10 bg-gradient-to-t from-sea-950/85 via-sea-950/15 to-transparent" />
              <div className="flex h-full flex-col justify-end p-5 text-white sm:p-6">
                <p className={`font-bold leading-tight tracking-[-0.03em] ${c.span?.includes("row-span") ? "text-4xl" : "text-2xl"}`}>{c.name}</p>
                <p className="mt-1 max-w-sm text-sm text-white/85">{c.line}</p>
              </div>
              <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md transition-colors group-hover:bg-white group-hover:text-sea-950">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <SectionHeading
          title="New in the UK"
          body="Recently listed homes, with prices in pounds and your chosen currency."
          action={<Link href="/uk/search" className={textLink}>View all listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <Suspense fallback={<ListingsSkeleton />}>
          <LatestListings country="GB" />
        </Suspense>
      </section>

      <section id="buying-in-the-uk" className="mt-24 scroll-mt-20 bg-sea-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <h2 className="text-[28px] font-bold leading-tight sm:text-4xl">Buying in the UK</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
              Anyone can buy property in the UK. Here is what to check, the tax on the purchase, how mortgages work and the rules for renting.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/uk/search?type=SALE" className="rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">
                Homes for sale
              </Link>
              <Link href="/uk/calculator" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition-colors hover:bg-white/10">
                Mortgage and stamp duty
              </Link>
            </div>
            <p className="mt-10 max-w-md text-xs leading-relaxed text-white/50">
              General information, not legal, tax or financial advice. Rules differ in each nation and change; check with a solicitor, a mortgage adviser or the tax authority before you buy or rent. Sources:{" "}
              <a className={source} href="https://www.gov.uk/stamp-duty-land-tax/residential-property-rates" target="_blank" rel="noopener noreferrer">GOV.UK, Stamp Duty rates</a>,{" "}
              <a className={source} href="https://revenue.scot/taxes/land-buildings-transaction-tax" target="_blank" rel="noopener noreferrer">Revenue Scotland, LBTT</a>,{" "}
              <a className={source} href="https://www.gov.wales/land-transaction-tax-rates-and-bands" target="_blank" rel="noopener noreferrer">Welsh Government, LTT</a>,{" "}
              <a className={source} href="https://www.gov.uk/government/publications/guide-to-the-renters-rights-act" target="_blank" rel="noopener noreferrer">GOV.UK, Renters&apos; Rights Act</a>,{" "}
              <a className={source} href="https://moneyfactscompare.co.uk/news/mortgages/ominous-outlook-for-mortgage-market/" target="_blank" rel="noopener noreferrer">Moneyfacts, mortgage rates</a>.
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
            {BUYING_FACTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="bg-sea-950 p-6 sm:p-7">
                <Icon className="size-6 text-mango-400" />
                <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 rounded-3xl bg-sand-50 p-8 ring-1 ring-sand-200 sm:p-12 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-[28px] font-bold leading-tight text-sea-950 sm:text-4xl">What will your home cost?</h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              See the deposit lenders usually ask, a monthly repayment at average fixed rates, and the stamp duty, LBTT or LTT where the home is.
            </p>
          </div>
          <Link href="/uk/calculator" className="flex items-center justify-center gap-2 rounded-full bg-sea-900 px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-sea-800">
            <Calculator className="size-5" /> Open the calculator
          </Link>
        </div>
      </section>
    </>
  );
}


/** Shown while the UK market is in progress: no listings, no search and no agent sign-up, only the notice. */
function ComingSoon() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <ScenePhoto photo="londonSouthwarkSunrise" scene="skyline" uid="uk-soon" sizes="100vw" priority />
      </div>
      <div className="grain absolute inset-0 -z-10 bg-gradient-to-b from-sea-950/70 via-sea-950/60 to-sea-950/85" />
      <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-24 text-center text-white sm:px-6">
        <span className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold ring-1 ring-white/30 backdrop-blur-md">Coming soon</span>
        <h1 className="mt-6 text-[40px] font-bold leading-[1.05] sm:text-6xl">The United Kingdom is on its way</h1>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/90">
          We are getting ready to open Go Search Property in the UK, with flats and houses for sale and to rent from agents who belong to an approved redress scheme. UK listings will appear here once we open.
        </p>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/75">Until then, no UK properties are advertised on Go Search Property.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/uae" className="rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">Browse the UAE</Link>
          <Link href="/thailand" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10">Browse Thailand</Link>
          <Link href="/" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10">Browse the Philippines</Link>
        </div>
        <p className="mt-10 text-sm text-white/70">
          An estate or letting agent in the UK?{" "}
          <Link href="/contact" className="font-semibold text-white underline underline-offset-2 hover:text-mango-300">Contact us</Link> to hear when listing opens.
        </p>
      </div>
    </section>
  );
}
