import type { Metadata } from "next";
import { CURRENCIES } from "@/lib/ph/currency";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Calculator, FileCheck2, Globe2, Landmark, MapPinned, ReceiptText, UserRoundCheck } from "lucide-react";
import { ListingsSkeleton } from "@/components/ph/latest-listings";
import { LatestListings } from "@/components/ph/latest-listings-cache";
import { PhSearchBox } from "@/components/ph/ph-search-box";
import { ScenePhoto } from "@/components/ph/scene-photo";
import type { SceneKey } from "@/components/ph/scenes";
import type { PhotoKey } from "@/lib/ph/photos";
import { ScenicHero, type HeroSlide } from "@/components/ph/scenic-hero";
import { locationsFor } from "@/lib/ph/locations";
import { SA_FAL_LICENCE } from "@/lib/markets";
import { NON_SAUDI_FEE_PERCENT, RETT_PERCENT } from "@/lib/saudi/financing";

export const metadata: Metadata = !SA_FAL_LICENCE
  ? { title: "Saudi Arabia: coming soon", robots: { index: false, follow: true }, alternates: { canonical: "/saudi" } }
  : {
  title: "Villas, apartments and off-plan property for sale and rent in Saudi Arabia",
  description:
    "Search villas, apartments and off-plan homes in Riyadh, Jeddah and across the Kingdom, from REGA-licensed brokers, with the advertising licence on every listing and prices in riyals and your currency.",
  alternates: { canonical: "/saudi" },
};

const SLIDES: HeroSlide[] = [
  { photo: "riyadhKingdomCentre", scene: "skyline", place: "Kingdom Centre, Riyadh", note: "Villas and apartments in north Riyadh, Al Olaya and KAFD" },
  { photo: "jeddahSunset", scene: "dunes", place: "Red Sea coast, Jeddah", note: "Sea-view homes on the Corniche and in Obhur" },
  { photo: "alulaAshar", scene: "mountains", place: "Ashar Valley, AlUla", note: "Homes from the Eastern Province to the mountains of Abha" },
];

const POPULAR = ["Al Olaya", "King Abdullah Financial District", "Al Malqa", "Hittin", "Al Shati", "Obhur"];

const CITIES: { name: string; photo?: PhotoKey; scene: SceneKey; line: string; span?: string }[] = [
  { name: "Riyadh", photo: "riyadhFaisaliah", scene: "skyline", line: "The capital: family villas in the north, towers in Al Olaya and KAFD", span: "md:col-span-2 md:row-span-2" },
  { name: "Jeddah", photo: "jeddahSunset", scene: "dunes", line: "Red Sea living on the Corniche and in Obhur", span: "md:col-span-2" },
  { name: "Dammam", scene: "skyline", line: "The Eastern Province's largest city" },
  { name: "Al Khobar", scene: "skyline", line: "Waterfront homes on the Gulf" },
  { name: "Madinah", scene: "domes", line: "Homes near the Prophet's Mosque" },
  { name: "Makkah", scene: "domes", line: "Homes near the Holy Mosque" },
  { name: "Abha", scene: "mountains", line: "Cool mountain air in Asir" },
  { name: "AlUla", photo: "alulaAshar", scene: "mountains", line: "Oasis and sandstone valleys" },
];

const TRUST = [
  { icon: UserRoundCheck, title: "REGA-licensed brokers only", body: "Every broker shows their FAL licence from the Real Estate General Authority." },
  { icon: FileCheck2, title: "Ad licence on every listing", body: "Each listing carries its own REGA advertising licence number, as the law requires." },
  { icon: Globe2, title: "Your currency, beside the riyal", body: `Price estimates in ${CURRENCIES.length - 1} currencies, from US dollars to pesos.` },
  { icon: MapPinned, title: "Non-Saudi buyers welcome", body: "Listings in zones approved for non-Saudi ownership are clearly marked." },
];

// Verified against the sources linked in the section (December 2026). General information, not legal advice.
const BUYING_FACTS = [
  {
    icon: Landmark,
    title: "Who can buy, and where",
    body: "Since January 2026 non-Saudis can own property in zones approved by the Cabinet, in Riyadh, Jeddah, Makkah and Madinah. In Makkah and Madinah, individual buyers must be Muslim. A legal resident may also own one home outside the zones, but not in Makkah or Madinah.",
  },
  {
    icon: ReceiptText,
    title: "Costs of buying",
    body: `Purchases pay the real estate transaction tax of ${RETT_PERCENT}%. Non-Saudis pay a further ${NON_SAUDI_FEE_PERCENT}% fee in Riyadh, Jeddah, Makkah and Madinah. Brokerage is 2.5% unless agreed otherwise in writing, paid by whoever hired the broker.`,
  },
  {
    icon: Calculator,
    title: "Home finance",
    body: "Under Saudi Central Bank (SAMA) rules, a Saudi citizen buying a first home can finance up to 90%; other buyers up to 70% at banks. Non-residents usually buy with cash.",
  },
  {
    icon: BadgeCheck,
    title: "Licences and registration",
    body: "Brokers need a FAL licence and every property ad its own REGA advertising licence. Property must have a registered title, and non-Saudis register their purchase on REGA's platform.",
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

export default function SaudiHomePage() {
  if (!SA_FAL_LICENCE) return <ComingSoon />; // switched on with the portal's FAL licence (src/lib/markets.ts)
  const flat = locationsFor("SA");
  const popular = POPULAR.map((name) => flat.find((l) => l.name === name)!).map((l) => ({ key: l.key, label: l.aliases.find((a) => a.length <= 4) ?? l.name }));

  return (
    <>
      <ScenicHero slides={SLIDES} label="Saudi Arabia destinations">
        <h1 className="mx-auto max-w-4xl text-center text-[42px] font-bold leading-[1.04] text-white [text-shadow:0_2px_24px_rgba(7,29,43,.45)] sm:text-6xl lg:text-[76px]">
          Find your home in Saudi Arabia
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-center text-[17px] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(7,29,43,.5)] sm:text-lg">
          Villas, apartments and off-plan homes from REGA-licensed brokers, in Riyadh, Jeddah and across the Kingdom. Prices in riyals, with your own currency alongside.
        </p>
        <div className="mt-10">
          <PhSearchBox popular={popular} country="SA" />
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
          title="Cities across the Kingdom"
          body="From the capital's new districts to the Red Sea, the Gulf coast and the mountains of the south."
          action={<Link href="/saudi/search" className={textLink}>All listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <div className="mt-9 grid auto-rows-[220px] gap-4 md:grid-cols-4">
          {CITIES.map((c) => (
            <Link key={c.name} href={`/saudi/search?location=${encodeURIComponent(c.name)}`} className={`group relative isolate overflow-hidden rounded-2xl ${c.span ?? ""}`}>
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
          title="New in Saudi Arabia"
          body="Recently listed homes, with prices in riyals and your chosen currency."
          action={<Link href="/saudi/search" className={textLink}>View all listings <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
        />
        <Suspense fallback={<ListingsSkeleton />}>
          <LatestListings country="SA" />
        </Suspense>
      </section>

      <section id="buying-in-saudi-arabia" className="mt-24 scroll-mt-20 bg-sea-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <h2 className="text-[28px] font-bold leading-tight sm:text-4xl">Buying in Saudi Arabia</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
              The Kingdom opened property ownership to non-Saudis in 2026. Whether you are Saudi, a resident or buying from abroad, here is how ownership, costs, financing and listings work.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/saudi/search?foreignEligible=1" className="rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">
                Homes open to non-Saudi buyers
              </Link>
              <Link href="/saudi/calculator" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition-colors hover:bg-white/10">
                Estimate the costs
              </Link>
            </div>
            <p className="mt-10 max-w-md text-xs leading-relaxed text-white/50">
              General information, not legal or financial advice. Zones and rules change; confirm them with REGA, your bank or a Saudi lawyer before you buy. Sources:{" "}
              <a className={source} href="https://www.deloitte.com/middle-east/en/services/tax/perspectives/implementing-regulations-to-the-non-saudi-real-estate-ownership-law.html" target="_blank" rel="noopener noreferrer">Deloitte</a>,{" "}
              <a className={source} href="https://saudigazette.com.sa/article/662706" target="_blank" rel="noopener noreferrer">Saudi Gazette</a>,{" "}
              <a className={source} href="https://rega.gov.sa/media/epbftwqe/real-estate-brokerage-law.pdf" target="_blank" rel="noopener noreferrer">REGA, Real Estate Brokerage Law</a>,{" "}
              <a className={source} href="https://gulfconstructiononline.com/Article/464369/Understanding_REGA%E2%80%99s_new_marketing_rules" target="_blank" rel="noopener noreferrer">Gulf Construction</a>.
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
              See how much a bank may finance under SAMA rules, a monthly payment at banks&apos; advertised rates, and the tax and fees on a purchase, then ask the broker for a sample computation.
            </p>
          </div>
          <Link href="/saudi/calculator" className="flex items-center justify-center gap-2 rounded-full bg-sea-900 px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-sea-800">
            <Calculator className="size-5" /> Open the calculator
          </Link>
        </div>
      </section>
    </>
  );
}

/**
 * Shown until the portal holds REGA's FAL licence for electronic real estate
 * platforms: no listings, no search and no broker sign-up, only the notice.
 */
function ComingSoon() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <ScenePhoto photo="riyadhKingdomCentre" scene="skyline" uid="saudi-soon" sizes="100vw" priority />
      </div>
      <div className="grain absolute inset-0 -z-10 bg-gradient-to-b from-sea-950/70 via-sea-950/60 to-sea-950/85" />
      <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-24 text-center text-white sm:px-6">
        <span className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold ring-1 ring-white/30 backdrop-blur-md">Coming soon</span>
        <h1 className="mt-6 text-[40px] font-bold leading-[1.05] sm:text-6xl">Saudi Arabia is on its way</h1>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/90">
          Property websites in Saudi Arabia need a licence from the Real Estate General Authority (REGA). We are applying for ours, and Saudi listings from REGA-licensed brokers will appear here once it is granted.
        </p>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/75">Until then, no Saudi properties are advertised on Go Search Property.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/uae" className="rounded-full bg-mango-500 px-5 py-3 text-sm font-bold text-sea-950 transition-colors hover:bg-mango-400">Browse the UAE</Link>
          <Link href="/" className="rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10">Browse the Philippines</Link>
        </div>
        <p className="mt-10 text-sm text-white/70">
          A broker in Saudi Arabia?{" "}
          <Link href="/contact" className="font-semibold text-white underline underline-offset-2 hover:text-mango-300">Contact us</Link> to hear when listing opens.
        </p>
      </div>
    </section>
  );
}
