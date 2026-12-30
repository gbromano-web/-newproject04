import Link from "next/link";
import { RATES_AS_OF, RATES_SOURCE } from "@/lib/ph/currency";
import { CurrencySelect } from "./ph/currency";
import { Logo } from "./logo";
import { SAMPLE_DATA, STATIC_PREVIEW } from "@/lib/ph/preview";
import { SA_FAL_LICENCE, UK_LIVE } from "@/lib/markets";

const cols = [
  {
    title: "Philippines",
    links: [
      ["Condos for rent in BGC", "/search?type=RENT&location=BGC"],
      ["House and lot in Cavite", "/search?type=SALE&propertyType=HOUSE_AND_LOT&location=Cavite"],
      ["Pre-selling condos in Makati", "/search?type=PRE_SELLING&location=Makati"],
      ["Condos open to foreign buyers", "/search?foreignEligible=1"],
      ["Buying from abroad", "/#buying-from-abroad"],
    ],
  },
  {
    title: "UAE",
    links: [
      ["Apartments in Dubai Marina", "/uae/search?type=SALE&location=Dubai Marina"],
      ["Villas in Dubai Hills Estate", "/uae/search?type=SALE&propertyType=HOUSE_AND_LOT&location=Dubai Hills Estate"],
      ["Off-plan in Abu Dhabi", "/uae/search?type=PRE_SELLING&location=Abu Dhabi"],
      ["Freehold homes", "/uae/search?foreignEligible=1"],
      ["Mortgage calculator", "/uae/calculator"],
    ],
  },
  {
    title: "Thailand",
    links: [
      ["Condos in Bangkok", "/thailand/search?type=SALE&propertyType=CONDOMINIUM&location=Bangkok"],
      ["Villas in Phuket", "/thailand/search?type=SALE&propertyType=HOUSE_AND_LOT&location=Phuket"],
      ["Condos in Pattaya", "/thailand/search?type=SALE&propertyType=CONDOMINIUM&location=Pattaya"],
      ["Condos foreigners can own", "/thailand/search?foreignEligible=1"],
      ["Home loan calculator", "/thailand/calculator"],
    ],
  },
  {
    title: "Malaysia",
    links: [
      ["Condos in Kuala Lumpur", "/malaysia/search?type=SALE&propertyType=CONDOMINIUM&location=Kuala%20Lumpur"],
      ["Homes for rent in KL", "/malaysia/search?type=RENT&location=Kuala%20Lumpur"],
      ["Homes in Penang", "/malaysia/search?type=SALE&location=Penang"],
      ["New launches", "/malaysia/search?type=PRE_SELLING"],
      ["Home loan calculator", "/malaysia/calculator"],
    ],
  },
  ...(UK_LIVE
    ? [{
    title: "United Kingdom",
    links: [
      ["Flats in London", "/uk/search?type=SALE&propertyType=CONDOMINIUM&location=London"],
      ["Homes to rent in London", "/uk/search?type=RENT&location=London"],
      ["Homes in Manchester", "/uk/search?type=SALE&location=Manchester"],
      ["Homes in Edinburgh", "/uk/search?type=SALE&location=Edinburgh"],
      ["Mortgage and stamp duty", "/uk/calculator"],
    ],
  }]
    : []),
  ...(SA_FAL_LICENCE
    ? [{
        title: "Saudi Arabia",
        links: [
          ["Villas in Riyadh", "/saudi/search?type=SALE&propertyType=HOUSE_AND_LOT&location=Riyadh"],
          ["Apartments in Jeddah", "/saudi/search?type=SALE&propertyType=CONDOMINIUM&location=Jeddah"],
          ["Off-plan in Riyadh", "/saudi/search?type=PRE_SELLING&location=Riyadh"],
          ["Open to non-Saudi buyers", "/saudi/search?foreignEligible=1"],
          ["Home finance calculator", "/saudi/calculator"],
        ],
      }]
    : []),
  { title: "For professionals", links: [["Agent sign in", STATIC_PREVIEW ? "/dashboard" : "/agent/sign-in"], ["Plans and pricing", "/pricing"], ["Get verified", "/contact#agents"], ["Advertise a project", "/contact#developers"]] },
  { title: "Company", links: [["About", "/about"], ["Contact", "/contact"], ["Terms", "/terms"], ["Privacy notice", "/privacy"]] },
];

export function SiteFooter() {
  return (
    <footer className="mt-28 bg-sea-950 text-white">
      <div className={`mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-3 ${[UK_LIVE, SA_FAL_LICENCE].filter(Boolean).length === 2 ? "lg:grid-cols-[1.4fr_repeat(8,1fr)]" : [UK_LIVE, SA_FAL_LICENCE].filter(Boolean).length === 1 ? "lg:grid-cols-[1.4fr_repeat(7,1fr)]" : "lg:grid-cols-[1.4fr_repeat(6,1fr)]"}`}>
        <div className="space-y-4">
          <Logo inverted />
          <p className="max-w-xs text-sm leading-relaxed text-white/65">
            Property in the Philippines, the UAE, Thailand{UK_LIVE || SA_FAL_LICENCE ? ", Malaysia" : " and Malaysia"}{UK_LIVE && (SA_FAL_LICENCE ? ", the UK" : " and the UK")}{SA_FAL_LICENCE && " and Saudi Arabia"}. Every agent shows a licence, registration or membership number you can check.
          </p>
          <CurrencySelect tone="dark" />
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="mb-4 text-sm font-semibold text-white">{c.title}</h3>
            <ul className="space-y-2.5 text-sm">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} prefetch={href.startsWith("/dashboard") ? false : undefined} className="text-white/60 transition-colors hover:text-white">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-white/45 sm:flex-row sm:justify-between sm:px-6">
          <p>© 2026 Go Search Property.{SAMPLE_DATA && " Sample listings for demonstration."}</p>
          <p>Converted prices are estimates using {RATES_SOURCE}, {RATES_AS_OF}. Transactions are in the local currency: pesos in the Philippines, dirhams in the UAE, baht in Thailand, ringgit in Malaysia{UK_LIVE && ", pounds in the UK"}{SA_FAL_LICENCE && ", riyals in Saudi Arabia"}.</p>
          {SA_FAL_LICENCE && <p>Saudi Arabia: REGA electronic real estate platform licence (FAL) {SA_FAL_LICENCE}.</p>}
        </div>
      </div>
    </footer>
  );
}
