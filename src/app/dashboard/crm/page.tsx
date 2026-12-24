import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ArrowLeft, ExternalLink } from "lucide-react";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { MARKETS, type CountryCode } from "@/lib/markets";
import { countryOfLicence } from "@/lib/server/listing-editor";
import { getSession } from "@/lib/server/agent-session";
import { connectionOf, crmApp, crmEnabled } from "@/lib/server/crm/connection";
import { waitingLeads } from "@/lib/server/crm/leads";
import { CrmForms } from "./crm-forms";

export const metadata: Metadata = { title: "Your CRM", robots: { index: false, follow: false } };

const when = (d: Date, country: CountryCode) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: MARKETS[country].timeZone }).format(d);

const PROBLEMS: Record<string, string> = {
  licence: "You can connect the CRM once your licence is verified.",
  busy: "Too many tries. Please wait a few minutes.",
  late: "The connection was not finished in time. Please connect again.",
  down: "The CRM could not be reached. Please try again in a minute.",
};

async function Crm({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const agent = (await getSession())?.agent;
  if (!agent || !crmEnabled()) redirect("/dashboard");
  const connection = await connectionOf(agent.id);
  const waiting = connection ? await waitingLeads(connection.id) : 0;
  const problem = PROBLEMS[String((await searchParams).problem ?? "")] ?? connection?.lastError;
  const broker = agent.licenseType !== "REAL_ESTATE_SALESPERSON";

  return (
    <>
      <h1 className="text-2xl font-bold text-sea-950 sm:text-[32px]">Your CRM</h1>
      <p className="mt-2 max-w-[60ch] text-sm text-ink-soft">
        {connection
          ? "Listings that you publish in the CRM appear here within minutes, and inquiries go to the CRM. Change listings there, not here."
          : `Manage listings and inquiries in one place. Listings that you publish in the CRM appear on this site, and new inquiries go to the CRM.${broker ? " This includes the salespersons under your licence." : ""}`}
      </p>
      {connection && (
        <a href={crmApp()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-sea-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sea-800">
          Open the CRM <ExternalLink className="size-4" />
        </a>
      )}
      {problem && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-mango-300/20 px-4 py-3 text-sm text-mango-700 ring-1 ring-mango-300">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {problem}
        </p>
      )}
      <section className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-line sm:p-8">
        {connection ? (
          <dl className="mb-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-soft">Last update</dt>
            <dd className="font-semibold text-ink">{connection.lastSyncAt ? when(connection.lastSyncAt, countryOfLicence(agent.licenseType)) : "Not yet"}</dd>
            {connection.planName && (
              <>
                <dt className="text-ink-soft">Plan</dt>
                <dd className="font-semibold text-ink">{connection.planName}, up to {connection.listingLimit} live listings</dd>
              </>
            )}
            {waiting > 0 && (
              <>
                <dt className="text-ink-soft">Inquiries not yet in the CRM</dt>
                <dd className="font-semibold text-ink">{waiting}, also listed on your <Link href="/dashboard" className="underline">dashboard</Link></dd>
              </>
            )}
          </dl>
        ) : (
          <p className="mb-5 text-sm text-ink">You continue in the CRM with this account, choose your workspace there and confirm. A new workspace is free.</p>
        )}
        <CrmForms connected={connection !== null} broken={Boolean(connection?.lastError)} />
      </section>
    </>
  );
}

export default function CrmPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (SAMPLE_DATA) redirect("/dashboard");
  return (
    <div className="bg-mist/60">
      <div className="mx-auto max-w-[720px] px-4 py-8 sm:px-6">
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sea-900 hover:text-lagoon-700">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-mist" />}>
          <Crm searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
