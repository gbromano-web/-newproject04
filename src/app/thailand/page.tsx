import type { Metadata } from "next";
import { CURRENCIES } from "@/lib/ph/currency";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, Building2, Calculator, Globe2, KeyRound, MapPinned, ReceiptText, UserRoundCheck } from "lucide-react";
import { ListingsSkeleton } from "@/components/ph/latest-listings";
import { LatestListings } from "@/components/ph/latest-listings-cache";
import { PhSearchBox } from "@/components/ph/ph-search-box";
import { ScenePhoto } from "@/components/ph/scene-photo";
import type { SceneKey } from "@/components/ph/scenes";
import type { PhotoKey } from "@/lib/ph/photos";
import { ScenicHero, type HeroSlide } from "@/components/ph/scenic-hero";
import { locationsFor } from "@/lib/ph/locations";
import { FET_USD } from "@/lib/thailand/financing";

export const metadata: Metadata = {
  title: "Condos, villas and houses for sale and rent in Thailand",
  description:
    "Search condos, villas and houses in Bangkok, Phuket, Pattaya, Chiang Mai and across Thailand, with condos foreigners can own clearly marked and prices in baht and your currency.",
  alternates: { canonical: "/thailand" },
};

const SLIDES: HeroSlide[] = [
  { photo: "bangkokRiverNight", scene: "skyline", place: "Chao Phraya River, Bangkok", note: "Condos on Sukhumvit, in Sathorn and by the river" },
  { photo: "phuketBeach", scene: "lagoon", place: "Phuket", note: "Pool villas and sea-view condos in Bang Tao, Kamala and Rawai" },
  { photo: "chiangMaiDoiSuthep", scene: "mountains", place: "Wat Phra That Doi Suthep, Chiang Mai", note: "Homes from Pattaya and Hua Hin to the mountains of the north" },
];

const POPULAR = ["Sukhumvit", "Thong Lo", "Sathorn", "Patong", "Bang Tao", "Jomtien"];

const CITIES: { name: string; photo?: PhotoKey; scene: SceneKey; line: string; span?: string }[] = [
  { name: "Bangkok", photo: "bangkokTowers", scene: "skyline", line: "Condos by the BTS and MRT, from Sukhumvit to the river", span: "md:col-span-2 md:row-span-2" },
  { name: "Phuket", photo: "phuketBeach", scene: "lagoon", line: "Pool villas and sea-view condos on the island", span: "md:col-span-2" },
  { name: "Pattaya", photo: "pattayaSkyline", scene: "lagoon", line: "Beachfront condos in Jomtien and Wong Amat" },
  { name: "Chiang Mai", photo: "chiangMaiDoiSuthep", scene: "mountains", line: "Nimman lofts and homes in the hills" },
  { name: "Hua Hin", photo: "huaHinBeach", scene: "lagoon", line: "Quiet seaside living near Bangkok" },
  { name: "Koh Samui", photo: "samuiCoast", scene: "lagoon", line: "Island villas in Chaweng and Bophut" },
  { name: "Krabi", photo: "aoNangSunset", scene: "mountains", line: "Limestone coast around Ao Nang" },
  { name: "Surin", photo: "surinBeach", scene: "lagoon", line: "Beach villas on Phuket's west coast" },
];

const TRUST = [
  { icon: UserRoundCheck, title: "Checked agents", body: "Thailand has no agent licence, so we check each agent's company registration or association membership." },
  { icon: KeyRound, title: "Foreign freehold marked", body: "Condos with foreign quota available are labelled, so you know what you can own." },
  { icon: Globe2, title: "Your currency, beside the baht", body: `Price estimates in ${CURRENCIES.length - 1} currencies, from US dollars to pesos.` },
  { icon: MapPinned, title: "Where foreigners buy", body: "Bangkok, Phuket, Pattaya, Chiang Mai, Hua Hin and the islands." },
];

// Verified against the sources linked in the section (December 2026). General information, not legal advice.
const BUYING_FACTS = [
  {
    icon: Building2,
    title: "What foreigners can own",
    body: "A condo unit, freehold in your own name, as long as foreigners together own no more than 49% of the building's floor area. Foreigners cannot own land: houses and villas are usually held on a registered lease of up to 30 years.",
  },
  {
    icon: Globe2,
    title: "Bringing the money in",
    body: `To buy a condo freehold, the money must come from abroad in a foreign currency. For transfers of US$${FET_USD.toLocaleString("en-US")} or more the Thai bank issues a Foreign Exchange Transaction form, which the Land Office needs to register the sale.`,
  },
  {
    icon: ReceiptText,
    title: "Costs of buying",
    body: "The transfer fee is 2% of the official appraised value, usually split between buyer and seller. The seller pays specific business tax (3.3%) or stamp duty (0.5%) and withholding tax. Thai buyers pay 0.01% on homes up to THB 7 million until 30 June 2027.",
  },
  {
    icon: Calculator,
    title: "Home loans",
    body: "Thai banks may lend Thai buyers up to 100% until 30 June 2027. Few banks lend to foreigners, mostly to people with a Thai work permit, and for less of the price; many foreign buyers pay cash.",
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

export default function ThailandHomePage() {
  const flat = locationsFor("TH");
  const popular = POPULAR.map((name) => flat.find((l) => l.name === name)!).map((l) => ({ key: l.key, label: l.aliases.find((a) => a.length <= 4) ?? l.name }));

  return (
    <>
      <ScenicHero slides={SLIDES} label="Thailand destinations">
        <h1 className="mx-auto max-w-4xl text-center text-[42px] font-bold leading-[1.04] text-white [text-shadow:0_2px_24px_rgba(7,29,43,.45)] sm:text-6xl lg:text-[76px]">
          Find your home in Thailand
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-center text-[17px] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(7,29,43,.5)] sm:text-lg">
          Condos, villas and houses from checked agents, in Bangkok, Phuket, Pattaya and across the country. Prices in baht, with your own currency alongside.
        </p>
        <div className="mt-10">
          <PhSearchBox popular={popular} country="TH" />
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
          title="Where to live in Thailand"
          body="From Bangkok's skyline to the beaches of the south and the mountains of the north."
          action={<Link href="/thailand/search" className={textLink}>All listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <div className="mt-9 grid auto-rows-[220px] gap-4 md:grid-cols-4">
          {CITIES.map((c) => (
            <Link key={c.name} href={`/thailand/search?location=${encodeURIComponent(c.name)}`} className={`group relative isolate overflow-hidden rounded-2xl ${c.span ?? ""}`}>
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
          title="New in Thailand"
          body="Recently listed homes, with prices in baht and your chosen currency."
          action={<Link href="/thailand/search" className={textLink}>View all listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <Suspense fallback={<ListingsSkeleton />}>
          <LatestListings country="TH" />
        </Suspense>
      </section>

      <section id="buying-in-thailand" className="mt-24 scroll-mt-20 bg-sea-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <h2 className="text-[28px] font-bold leading-tight sm:text-4xl">Buying in Thailand</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
              Foreigners can own condos in Thailand, but not land. Here is what you can buy, how to bring the money in, and what it costs.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/thailand/search?foreignEligible=1" className="rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">
                Condos foreigners can own
              </Link>
              <Link href="/thailand/calculator" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition-colors hover:bg-white/10">
                Estimate the costs
              </Link>
            </div>
            <p className="mt-10 max-w-md text-xs leading-relaxed text-white/50">
              General information, not legal or financial advice. Rules change; confirm them with the Land Department, your bank or a Thai lawyer before you buy. Sources:{" "}
              <a className={source} href="https://chambers.com/practice-guides/guides/real-estate-2026/thailand/trends-and-developments" target="_blank" rel="noopener noreferrer">Chambers, Real Estate 2026</a>,{" "}
              <a className={source} href="https://thethaiger.com/legal/property/buying/" target="_blank" rel="noopener noreferrer">Thaiger</a>,{" "}
              <a className={source} href="https://www.nationthailand.com/40068133" target="_blank" rel="noopener noreferrer">Nation Thailand, reduced fees</a>,{" "}
              <a className={source} href="https://propertyscout.co.th/en/finance-legal/ltv-rules-second-home/" target="_blank" rel="noopener noreferrer">PropertyScout, LTV rules</a>.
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
              See what a bank may lend you, a monthly payment at banks&apos; rates, and your share of the fees, then ask the agent for a sample computation.
            </p>
          </div>
          <Link href="/thailand/calculator" className="flex items-center justify-center gap-2 rounded-full bg-sea-900 px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-sea-800">
            <Calculator className="size-5" /> Open the calculator
          </Link>
        </div>
      </section>
    </>
  );
}

