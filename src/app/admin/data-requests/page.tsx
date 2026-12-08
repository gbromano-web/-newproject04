import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { getSession } from "@/lib/server/agent-session";
import { isAdminEmail } from "@/lib/server/admin";
import { DATA_REQUEST_DAYS, dataRequests } from "@/lib/server/crm";
import { closeRequest, eraseForRequest, logDataRequest } from "@/app/dashboard/leads/actions";

export const metadata: Metadata = { title: "Customer data requests", robots: { index: false, follow: false } };

const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dubai" }).format(d);
const KIND: Record<string, string> = { ACCESS: "See their data", CORRECTION: "Correct their data", ERASURE: "Erase their data", OBJECTION: "Stop contacting them" };
const input = "rounded-full border border-line bg-white px-3 py-1.5 text-sm";
const btn = "rounded-full bg-sea-900 px-4 py-1.5 text-sm font-semibold text-white hover:bg-sea-800";

async function Requests({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const session = await getSession();
  if (!session || !isAdminEmail(session.email)) notFound();
  const { ok, err } = await searchParams;
  const list = await dataRequests();
  return (
    <>
      <h1 className="text-2xl font-bold text-sea-950 sm:text-[32px]">Customer data requests</h1>
      <p className="mt-1 text-sm text-ink-soft">
        When a buyer asks to see, correct or erase their details, or not to be contacted, log it here and close it within {DATA_REQUEST_DAYS} days.
        Check the person is who they say they are (reply from the email on the lead) before sending or erasing anything.
      </p>
      {ok && <p role="status" className="mt-4 rounded-2xl bg-lagoon-50 px-4 py-3 text-sm text-lagoon-800 ring-1 ring-lagoon-600/20">{ok}</p>}
      {err && <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-mango-300/20 px-4 py-3 text-sm text-mango-700 ring-1 ring-mango-300"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{err}</p>}

      <form action={logDataRequest} className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-5 ring-1 ring-line" aria-label="Log a request">
        <label className="text-sm">
          <span className="block text-xs font-semibold text-ink-soft">Request</span>
          <select name="kind" required defaultValue="" className={input}>
            <option value="" disabled>Choose…</option>
            {Object.entries(KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="min-w-0 flex-1 basis-56 text-sm">
          <span className="block text-xs font-semibold text-ink-soft">Person&apos;s email</span>
          <input name="email" type="email" required className={`${input} w-full`} />
        </label>
        <label className="min-w-0 flex-1 basis-56 text-sm">
          <span className="block text-xs font-semibold text-ink-soft">Note</span>
          <input name="note" maxLength={2000} className={`${input} w-full`} />
        </label>
        <button className={btn}>Log request</button>
      </form>

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-ink-soft ring-1 ring-line">No requests yet.</p>
      ) : (
        <ul className="mt-6 space-y-3" aria-label="Requests">
          {list.map((r) => {
            const open = r.status === "OPEN";
            const late = r.overdue;
            return (
              <li key={r.id} className="rounded-2xl bg-white p-5 ring-1 ring-line">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-bold text-sea-950">{KIND[r.kind] ?? r.kind} · <span className="break-all font-normal">{r.email}</span></h2>
                  <span className={`text-xs font-semibold ${late ? "text-rose-700" : "text-ink-soft"}`}>
                    {open ? `${late ? "Overdue: was due" : "Due"} ${when(r.dueAt)}` : `${r.status === "DONE" ? "Done" : "Refused"} ${r.closedAt ? when(r.closedAt) : ""}`}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-soft">Received {when(r.receivedAt)} · {r.leads} {r.leads === 1 ? "lead" : "leads"} with this email{r.note ? ` · ${r.note}` : ""}</p>
                {!open && r.resolution && <p className="mt-1 text-sm text-ink">{r.resolution}</p>}
                {open && (
                  <div className="mt-3 flex flex-wrap gap-4">
                    {r.kind === "ERASURE" && r.leads > 0 && (
                      <form action={eraseForRequest} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={r.id} />
                        <label className="text-xs text-ink-soft">Type ERASE to confirm <input name="confirm" required pattern="ERASE" className={`${input} w-24`} aria-label="Type ERASE to confirm" /></label>
                        <button className="rounded-full bg-rose-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-rose-800">Erase their details</button>
                      </form>
                    )}
                    <form action={closeRequest} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <input name="resolution" required maxLength={2000} placeholder="What was done" aria-label="What was done" className={`${input} min-w-0 flex-1 basis-48`} />
                      <select name="status" aria-label="Outcome" className={input}><option value="DONE">Done</option><option value="REFUSED">Refused</option></select>
                      <button className={btn}>Close</button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function DataRequestsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  if (SAMPLE_DATA) notFound();
  return (
    <div className="bg-mist/60">
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6">
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sea-900 hover:text-lagoon-700">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-mist" />}>
          <Requests searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
