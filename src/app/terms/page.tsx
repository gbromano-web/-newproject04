import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, operatorLine } from "@/components/legal-page";
import { SA_FAL_LICENCE, UK_LIVE } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using Go Search Property, a property listing portal for the Philippines.",
  alternates: { canonical: "/terms" },
};

const sections: [string, React.ReactNode][] = [
  [
    "About these terms",
    <>
      <p>
        Go Search Property (gosearchproperty.com) is operated by {operatorLine()}. By using the site you agree to these terms. If you do not agree, please do not use the site.
      </p>
    </>,
  ],
  [
    "What the site is",
    <>
      <p>
        Go Search Property is a listing portal. It shows properties for sale and for rent in the Philippines, the United Arab Emirates, Thailand, Malaysia{UK_LIVE && ", the United Kingdom"}{SA_FAL_LICENCE && " and Saudi Arabia"} that real estate brokers, salespersons and agents publish, and passes your inquiries to them.
      </p>
      <p>
        We are not a party to any sale, lease or reservation. We do not act as your broker or agent, hold deposits or reservation fees, or give legal, tax or financial advice. Deal directly with the listing agent, and never pay anyone through a link or account you cannot verify.
      </p>
    </>,
  ],
  [
    "Listings and agents",
    <>
      <p>
        Agents are responsible for their listings, including price, availability, size, title status, photos and any claims about foreign ownership eligibility. We check that agents show a PRC licence number (brokers) or DHSUD accreditation and a supervising broker (salespersons), as required by the Real Estate Service Act (Republic Act No. 9646), but we do not inspect properties or verify every detail.
      </p>
      <p>
        Before paying anything, check the title with the Registry of Deeds, confirm the agent&apos;s licence on the PRC website, and, for pre-selling projects, confirm the developer&apos;s DHSUD licence to sell.
      </p>
      <p>
        In the UAE, agents must be registered with the regulator of the emirate where the property is, and listings in Dubai, Abu Dhabi and Ras Al Khaimah must show that emirate&apos;s advertising permit. Before paying anything, check the broker and the permit with the emirate&apos;s land department or regulator, confirm whether the property is freehold for your nationality, and, for off-plan projects, make sure payments go to the project&apos;s registered escrow account.
      </p>
      <p>
        Thailand has no licence for real estate agents. We check that each agent listing in Thailand has a registered company or belongs to a real estate association, but that is not a licence or a guarantee. Before paying anything, check the title deed at the Land Office, and, if you are not a Thai citizen, that a condo still has foreign quota and that your money arrives from abroad in a foreign currency. Foreigners cannot own land in Thailand; houses and villas are usually leased, for up to 30 years. For off-plan condos, check the project&apos;s permits and use the standard reservation contract.
      </p>
      <p>
        In Malaysia, only estate agents registered with the Board of Valuers, Appraisers, Estate Agents and Property Managers (BOVAEA), and negotiators registered under them, may market property, and every advert must show the agent&apos;s registration number and the firm&apos;s. We check both on the Board&apos;s register before a Malaysian agent&apos;s listings go live; that is not a guarantee. New launches must show the developer&apos;s advertising and sales permit from the Ministry of Local Government Development (KPKT). Foreign buyers need the state&apos;s consent and must pay at least the state&apos;s minimum price; Bumiputera and low-cost units are not open to them. Before paying anything, check the title at the land office, the developer and permit on KPKT&apos;s TEDUH portal, and use a lawyer for the sale and purchase agreement.
      </p>
      <p>
        The UK has no licence for estate or letting agents, but every estate agent, and every letting agent in England and Wales, must belong to an approved redress scheme. We check each UK agent&apos;s membership of The Property Ombudsman or Property Redress (or a Scottish letting agent&apos;s entry on the Letting Agent Register) before their listings go live; that is not a guarantee. UK listings must show the council tax band, the EPC rating and, for sales, the tenure (with the years left on a lease, the service charge and ground rent); lettings must show the rent and deposit. In England, from 1 May 2026, a letting must advertise a rent, agents may not invite or accept offers above it, and no more than one month&apos;s rent can be asked in advance. Before buying, use a solicitor or licensed conveyancer and get a survey; before renting, check that the deposit will be protected in a government-approved scheme.
      </p>
      {SA_FAL_LICENCE && (
        <p>
          In Saudi Arabia, brokers must hold a FAL licence from the Real Estate General Authority (REGA), and every listing must show its own REGA advertising licence number. Go Search Property operates as a licensed electronic real estate platform (FAL licence {SA_FAL_LICENCE}). Before paying anything, check the broker&apos;s licence and the advertising licence with REGA, confirm that the title is registered and, if you are not a Saudi citizen, that the property is in a zone where you may own it. For off-plan projects, check the project&apos;s Wafi licence and make sure payments go to its escrow account.
        </p>
      )}
    </>,
  ],
  [
    "Prices, conversions and calculators",
    <>
      <p>
        Prices are in {SA_FAL_LICENCE ? "Philippine pesos, UAE dirhams, Thai baht, Malaysian ringgit, pounds sterling or Saudi riyals" : "Philippine pesos, UAE dirhams, Thai baht, Malaysian ringgit or pounds sterling"} as set by the agent. Amounts shown in other currencies are estimates using Bangko Sentral ng Pilipinas reference rates and are for guidance only. Loan, mortgage and amortization figures from our calculators are estimates; the bank, Pag-IBIG Fund or developer sets the final terms.
      </p>
    </>,
  ],
  [
    "Inquiries",
    <>
      <p>
        When you send an inquiry or tap Viber or WhatsApp, the details you give are shared with the listing agent so they can reply. How we handle your personal data is explained in our <Link href="/privacy" className="font-semibold text-sea-900 underline underline-offset-2">Privacy notice</Link>.
      </p>
    </>,
  ],
  [
    "Acceptable use",
    <>
      <p>
        Do not post or send false, misleading or unlawful content, impersonate anyone, collect agents&apos; or buyers&apos; contact details for marketing, copy listings in bulk, or interfere with the site&apos;s security or operation. We may remove listings or close accounts that break these terms or the law.
      </p>
    </>,
  ],
  [
    "Paid plans for agents",
    <>
      <p>
        Agents can use the free plan or a paid plan, described on the <Link href="/pricing" className="font-semibold text-sea-900 underline">pricing page</Link>. Paid plans are subscriptions billed in advance for the period shown there, in US dollars, plus VAT where it applies. If your card is in another currency, your bank converts the amount and may charge its own fee. Payments are handled by Stripe; we never see or store card details.
      </p>
      <p>
        A plan renews automatically at the end of each period until you cancel it. You can cancel at any time in Plan and billing, then Manage billing. Your plan then continues until the end of the period already paid, and the unused part is not refunded, except where the law requires a refund.
      </p>
      <p>
        If a payment fails we try again for a short time. If it still fails, or a plan ends, your account moves to the free plan. If you then have more live listings than that plan allows, we tell you in your dashboard and pause the newest ones after 14 days, unless you pause some yourself or choose a plan. Paused listings are kept and can be published again.
      </p>
      <p>
        We will email you at least 30 days before we change the price of your plan or end a free offer you are on.
      </p>
    </>,
  ],
  [
    "Our liability",
    <>
      <p>
        We provide the site as it is and work to keep it accurate and available, but we cannot promise that listings are complete, current or error-free, or that the site will always be available. To the extent the law allows, we are not liable for losses arising from a transaction between you and an agent, seller, lessor or developer.
      </p>
    </>,
  ],
  [
    "Changes and governing law",
    <>
      <p>
        We may update these terms; the date above shows the latest version. These terms are governed by the laws of the Republic of the Philippines.
      </p>
    </>,
  ],
  [
    "Contact",
    <>
      <p>
        Questions about these terms: <ContactEmail />.
      </p>
    </>,
  ],
];

export default function TermsPage() {
  return <LegalPage title="Terms of use" intro="The rules for using Go Search Property." updated="30 December 2026" sections={sections} />;
}
