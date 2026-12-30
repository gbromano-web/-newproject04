import type { Metadata } from "next";
import { ContactEmail, LegalPage, operatorLine } from "@/components/legal-page";
import { SA_FAL_LICENCE } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "How Go Search Property collects, uses, shares and keeps your personal data, and how to exercise your rights under the Philippine Data Privacy Act of 2012 and the UAE Personal Data Protection Law.",
  alternates: { canonical: "/privacy" },
};

// Keep in step with purge_old_leads() in prisma/sql/postgis.sql
const RETENTION_MONTHS = 24;

const sections: [string, React.ReactNode][] = [
  [
    "Who we are",
    <>
      Go Search Property is operated by {operatorLine()}, the personal information controller for this website. Our Data Protection Officer can be reached at <ContactEmail />.
    </>,
  ],
  [
    "What we collect",
    <ul key="collect" className="list-disc space-y-1.5 pl-5">
      <li>When you send an inquiry or request a sample computation: your name, email, mobile number (optional), message, and the financing figures you chose.</li>
      <li>When you tap Viber or WhatsApp on a listing: which listing and agent, and your browser type. The conversation itself happens in that app, not on our site.</li>
      <li>For security: a one-way, salted code made from your IP address, used to stop spam. We do not store your IP address itself.</li>
      <li>On your device: your preferred display currency and country, kept in your browser only (the country choice also in a cookie, so the home page opens for that country).</li>
      <li>From agents: name, mobile, licence or broker registration numbers, brokerage, listings and photos, and, on a paid plan, billing name, address, tax number and plan history. Card details are entered on Stripe&apos;s page and never reach us; we receive only the card brand and last four digits.</li>
    </ul>,
  ],
  [
    "Why we use it",
    <>
      To pass your inquiry to the agent of the listing you chose so they can reply, to prepare the computation you asked for, and to protect the site from abuse. We process inquiry details on the basis of your consent, which you give with the checkbox on the form. For agents, we process account, licence and billing details to provide the service they signed up for, to check their licence, and to keep the tax and accounting records the law requires.
    </>,
  ],
  [
    "Who we share it with",
    <>
      Only the licensed agent or agency handling the listing, and the service providers that run the site for us under contract: Vercel (website hosting), Supabase (database, sign-in and photo storage, in Ireland) and, for agents on a paid plan, Stripe (card payments and invoices). When an agent manages their listings in our CRM, your inquiry is passed to it, so that they can answer you there. We do not sell your data or use it for advertising.
    </>,
  ],
  [
    SA_FAL_LICENCE ? "Data stored outside the countries we serve" : "Data stored outside the countries we serve",
    <>
      Our database is in the European Union (Ireland), and our hosting and payment providers may process data in the United States and other countries. Each provider is bound by a contract to protect it to a standard at least equal to the Data Privacy Act, the UAE Personal Data Protection Law, Thailand&apos;s Personal Data Protection Act and Malaysia&apos;s Personal Data Protection Act 2010 (including its rules on transfers abroad), and to the UK GDPR&apos;s safeguards for data sent outside the UK (the UK recognises the European Union as adequate; for the United States we rely on the UK Extension to the EU-US Data Privacy Framework or the UK&apos;s International Data Transfer Addendum){SA_FAL_LICENCE && ", and to the safeguards the Saudi Personal Data Protection Law requires for transfers abroad"}, and to use it only to provide its service to us. You can ask us for details of these safeguards at <ContactEmail />.
    </>,
  ],
  [
    "How long we keep it",
    <>
      Inquiry details are kept for {RETENTION_MONTHS} months, then your name, contact details and message are erased automatically. We keep only anonymous counts (for example, how many inquiries a listing received). Agents&apos; billing records and invoices are kept for as long as {SA_FAL_LICENCE ? "Saudi, UAE, Thai, UK" : "UAE, Thai, UK"} and Philippine tax law requires.
    </>,
  ],
  [
    "Your rights",
    <>
      Under the Data Privacy Act of 2012 (Republic Act No. 10173) you may ask what data we hold about you, get a copy, have it corrected, object to its use, withdraw your consent, or have it erased. Write to <ContactEmail />; we will confirm your identity and respond as soon as possible. If you are not satisfied, you may complain to the National Privacy Commission at privacy.gov.ph.
      <br />
      <br />
      If you use the site in the United Arab Emirates, you have similar rights under Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data, and you can contact us the same way.
      <br />
      <br />
      If you use the site in Thailand, you have similar rights under the Personal Data Protection Act B.E. 2562 (2019), including to access, correct, delete or move your data and to object to its use. Contact us the same way; if you are not satisfied, you may complain to the Personal Data Protection Committee (PDPC).
      <br />
      <br />
      If you use the site in Malaysia, the Personal Data Protection Act 2010 gives you the right to access and correct your data, to withdraw consent and to ask us to stop using it for direct marketing. We use your inquiry only to pass it to the agent you contacted. Contact us the same way; you may also complain to the Personal Data Protection Commissioner (JPDP).
      <br />
      <br />
      If you use the site in the United Kingdom, the UK GDPR and the Data Protection Act 2018 give you the right to be informed, to access your data, to have it corrected or erased, to restrict or object to its use, and to move it. We use your inquiry to pass it to the agent you contacted (to take the steps you asked for) and for our legitimate interest in running and protecting the site. Contact us the same way; you may also complain to the Information Commissioner&apos;s Office (ICO) at ico.org.uk.
      {SA_FAL_LICENCE && (
        <>
          <br />
          <br />
          If you use the site in Saudi Arabia, you have similar rights under the Personal Data Protection Law (Royal Decree No. M/19 of 1443H), including to be informed, to access your data, to have it corrected and to have it destroyed when it is no longer needed. Contact us the same way; if you are not satisfied, you may complain to the Saudi Data and AI Authority (SDAIA).
        </>
      )}
    </>,
  ],
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy notice" intro="How we handle your personal data when you use Go Search Property." updated="30 December 2026" sections={sections} />;
}
