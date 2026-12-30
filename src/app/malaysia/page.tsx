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

export const metadata: Metadata = {
  title: "Condos and homes for sale and rent in Malaysia",
  description:
    "Search condos, terrace houses and new launches for sale and rent in Kuala Lumpur, Penang, Johor Bahru and across Malaysia, from BOVAEA-registered agents, with prices in ringgit and your currency.",
  alternates: { canonical: "/malaysia" },
};

const SLIDES: HeroSlide[] = [
  { photo: "klSkylineSunset", scene: "skyline", place: "Kuala Lumpur at sunset", note: "Condos and serviced residences from KLCC to Mont Kiara" },
  { photo: "penangGeorgeTownCoast", scene: "lagoon", place: "George Town, Penang", note: "Sea-view condos and heritage homes on Penang Island" },
  { photo: "langkawiSkyCab", scene: "mountains", place: "Langkawi, Kedah", note: "Homes in Johor Bahru, Langkawi, Kota Kinabalu and beyond" },
];

const POPULAR = ["KLCC", "Mont Kiara", "Bangsar", "Petaling Jaya", "George Town", "Iskandar Puteri"];

const CITIES: { name: string; photo?: PhotoKey; scene: SceneKey; line: string; span?: string }[] = [
  { name: "Kuala Lumpur", photo: "klPetronas", scene: "skyline", line: "From KLCC towers to family homes in Bangsar and Mont Kiara", span: "md:col-span-2 md:row-span-2" },
  { name: "Penang", photo: "penangHeritage", scene: "domes", line: "George Town heritage and sea-view condos", span: "md:col-span-2" },
  { name: "Langkawi", photo: "langkawiPantaiTengah", scene: "lagoon", line: "Island homes by the Andaman Sea" },
  { name: "Kota Kinabalu", photo: "kotaKinabaluSunset", scene: "lagoon", line: "Sabah's capital, by the sea" },
  { name: "Selangor", scene: "skyline", line: "Petaling Jaya, Subang Jaya and Cyberjaya" },
  { name: "Johor", scene: "skyline", line: "Johor Bahru and Iskandar Puteri, next to Singapore" },
  { name: "Melaka", scene: "domes", line: "A heritage city on the Straits" },
  { name: "Pahang", scene: "mountains", line: "Cool homes in Genting and Cameron Highlands" },
];

const TRUST = [
  { icon: UserRoundCheck, title: "Registered agents", body: "Every agent's REN, REA or PEA number and firm are checked on BOVAEA's register before their listings go live, and shown on each listing." },
  { icon: FileCheck2, title: "Permits on new launches", body: "New launches show the developer's KPKT advertising and sales permit number." },
  { icon: Globe2, title: "Your currency, beside the ringgit", body: `Price estimates in ${CURRENCIES.length - 1} currencies, from US dollars to Singapore dollars.` },
  { icon: MapPinned, title: "Peninsula and Borneo", body: "From Kuala Lumpur and Penang to Johor, Sabah and Sarawak." },
];

// Verified against the sources linked in the section (December 2026). General information, not legal or tax advice.
const BUYING_FACTS = [
  {
    icon: KeyRound,
    title: "What foreigners can buy",
    body: "Foreigners can buy homes in Malaysia with the state's consent, at or above each state's minimum price: RM1 million in Kuala Lumpur and Johor, RM2 million in most of Selangor, and on Penang Island RM1 million for condos and RM3 million for landed homes. Bumiputera lots and low-cost homes are not open to them.",
  },
  {
    icon: ReceiptText,
    title: "Stamp duty",
    body: "On the transfer: 1% of the first RM100,000, 2% up to RM500,000, 3% up to RM1 million and 4% above. Foreign buyers pay a flat 8% on homes from 1 January 2026. Malaysians buying a first home up to RM500,000 pay none until the end of 2027. The loan agreement adds 0.5%.",
  },
  {
    icon: Calculator,
    title: "Home loans",
    body: "Banks lend up to 90% on a first or second housing loan; Bank Negara caps the third at 70%. Foreign buyers usually get 60% to 80%. Bank Negara has held its policy rate at 2.75% since July 2025, and home loans run about 4% to 4.5%.",
  },
  {
    icon: ShieldCheck,
    title: "New launches",
    body: "Developers may only advertise or sell a project once KPKT has issued its advertising and sales permit. Check the developer and permit on KPKT's TEDUH portal before paying a booking fee.",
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

export default function MalaysiaHomePage() {
  const flat = locationsFor("MY");
  const popular = POPULAR.map((name) => flat.find((l) => l.name === name)!).map((l) => ({ key: l.key, label: l.aliases.find((a) => a.length <= 4) ?? l.name }));

  return (
    <>
      <ScenicHero slides={SLIDES} label="Malaysian cities">
        <h1 className="mx-auto max-w-4xl text-center text-[42px] font-bold leading-[1.04] text-white [text-shadow:0_2px_24px_rgba(7,29,43,.45)] sm:text-6xl lg:text-[76px]">
          Find your home in Malaysia
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-center text-[17px] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(7,29,43,.5)] sm:text-lg">
          Condos, terrace houses and new launches from registered agents, in Kuala Lumpur, Penang, Johor Bahru and across Malaysia. Prices in ringgit, with your own currency alongside.
        </p>
        <div className="mt-10">
          <PhSearchBox popular={popular} country="MY" />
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
          title="Where to live in Malaysia"
          body="From Kuala Lumpur's towers to Penang's heritage streets and the islands of the north."
          action={<Link href="/malaysia/search" className={textLink}>All listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <div className="mt-9 grid auto-rows-[220px] gap-4 md:grid-cols-4">
          {CITIES.map((c) => (
            <Link key={c.name} href={`/malaysia/search?location=${encodeURIComponent(c.name)}`} className={`group relative isolate overflow-hidden rounded-2xl ${c.span ?? ""}`}>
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
          title="New in Malaysia"
          body="Recently listed homes, with prices in ringgit and your chosen currency."
          action={<Link href="/malaysia/search" className={textLink}>View all listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <Suspense fallback={<ListingsSkeleton />}>
          <LatestListings country="MY" />
        </Suspense>
      </section>

      <section id="buying-in-malaysia" className="mt-24 scroll-mt-20 bg-sea-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <h2 className="text-[28px] font-bold leading-tight sm:text-4xl">Buying in Malaysia</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
              Foreigners can buy homes above each state&apos;s minimum price. Here is what you can buy, the stamp duty, and how home loans and new launches work.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/malaysia/search?foreignEligible=1" className="rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">
                Homes foreigners can buy
              </Link>
              <Link href="/malaysia/calculator" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition-colors hover:bg-white/10">
                Home loan and stamp duty
              </Link>
            </div>
            <p className="mt-10 max-w-md text-xs leading-relaxed text-white/50">
              General information, not legal, tax or financial advice. Each state sets its own rules for foreign buyers and they change; check with a lawyer and your bank before you buy. Sources:{" "}
              <a className={source} href="https://www.bnm.gov.my/monetary-stability/mpc-meetings" target="_blank" rel="noopener noreferrer">Bank Negara Malaysia, policy rate</a>,{" "}
              <a className={source} href="https://www.bnm.gov.my/-/measures-in-promoting-a-stable-and-sustainable-property-market-and-sound-financial-and-debt-management-of-households" target="_blank" rel="noopener noreferrer">Bank Negara Malaysia, 70% limit on a third housing loan</a>,{" "}
              <a className={source} href="https://hba.org.my/laws/housing_reg/2007/2007-12-01-hdr.htm" target="_blank" rel="noopener noreferrer">Housing Development Regulations 1989</a>.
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
              See what a bank may lend you, a monthly instalment at typical rates, and the stamp duty for Malaysians and foreign buyers.
            </p>
          </div>
          <Link href="/malaysia/calculator" className="flex items-center justify-center gap-2 rounded-full bg-sea-900 px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-sea-800">
            <Calculator className="size-5" /> Open the calculator
          </Link>
        </div>
      </section>
    </>
  );
}

