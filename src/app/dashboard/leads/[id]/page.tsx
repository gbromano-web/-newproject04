import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ArrowLeft, Eye } from "lucide-react";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { CHANNEL_LABEL, COMPLAINT_WITHIN_WORKING_DAYS, RATABLE_STAGES, STAGES, contactPermission, replyDeadline, stageLabel, stageOf } from "@/lib/crm";
import { getSession } from "@/lib/server/agent-session";
import { getLead, viewerOf, type LeadEventRow } from "@/lib/server/crm";
import { complaint, moveStage, note, rating, reassign, replied, resolve, reveal } from "../actions";

export const metadata: Metadata = { title: "Lead", robots: { index: false, follow: false } };

/** Same as the listing editor: one placeholder so the shell prerenders; real ids render on request. */
export function generateStaticParams() {
  return [{ id: "__placeholder__" }];
}

const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" }).format(d);
const btn = "rounded-full bg-sea-900 px-4 py-1.5 text-sm font-semibold text-white hover:bg-sea-800";
const box = "rounded-2xl bg-white p-5 ring-1 ring-line";

function describe(e: LeadEventRow) {
  const d = (e.data ?? {}) as Record<string, string | number>;
  switch (e.type) {
    case "stage_changed": return `Stage: ${stageLabel(String(d.from))} → ${stageLabel(String(d.to))}`;
    case "replied": return "First reply to the buyer";
    case "assigned": return "Reassigned";
    case "note": return `Note: ${d.text}`;
    case "rated": return `Rated ${d.rating}/5`;
    case "complaint_opened": return `Complaint: ${d.note}`;
    case "complaint_resolved": return `Complaint closed: ${d.resolution}`;
    case "contact_revealed": return "Contact details viewed";
    default: return e.type.replace(/_/g, " ");
  }
}

function Hidden({ id, back }: { id: string; back: string }) {
  return <><input type="hidden" name="leadId" value={id} /><input type="hidden" name="back" value={back} /></>;
}

async function Lead({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/agent/sign-in?next=/dashboard/leads");
  const v = await viewerOf(session);
  if (!v) redirect("/dashboard");
  const { id } = await params;
  const { ok, err } = await searchParams;
  const l = await getLead(v, id.slice(0, 64));
  if (!l) notFound();
  const stage = stageOf(l.status);
  const perm = contactPermission(l);
  const deadline = replyDeadline(l);
  const back = `/dashboard/leads/${l.id}`;
  const complaintOpen = l.complaintAt && !l.complaintResolvedAt;

  return (
    <>
      <h1 className="text-2xl font-bold text-sea-950 sm:text-[32px]">{l.name ?? `${CHANNEL_LABEL[l.channel] ?? l.channel} lead`}</h1>
      <p className="mt-1 text-sm text-ink-soft">
        {stageLabel(l.status)} · {CHANNEL_LABEL[l.channel] ?? l.channel} · received {when(l.createdAt)} · responsible: {l.responsibleName}
      </p>

      {ok && <p role="status" className="mt-4 rounded-2xl bg-lagoon-50 px-4 py-3 text-sm text-lagoon-800 ring-1 ring-lagoon-600/20">{ok}</p>}
      {err && <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-mango-300/20 px-4 py-3 text-sm text-mango-700 ring-1 ring-mango-300"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{err}</p>}
      {deadline.kind === "late" && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-200">Late — reply now. This buyer has waited more than 24 hours.</p>}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <section className={box} aria-labelledby="buyer-h">
            <h2 id="buyer-h" className="font-bold text-sea-950">Buyer</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[160px_1fr]">
              <dt className="text-ink-soft">Email</dt><dd className="text-ink">{l.email ?? "—"}</dd>
              <dt className="text-ink-soft">Mobile</dt><dd className="text-ink">{l.mobile ?? "—"}</dd>
              <dt className="text-ink-soft">OK to contact</dt><dd className={perm.ok ? "text-lagoon-800" : "font-semibold text-rose-700"}>{perm.label}</dd>
              <dt className="text-ink-soft">Listing</dt>
              <dd>{l.listingSlug ? <Link href={`/property/${l.listingSlug}`} className="text-sea-900 hover:text-lagoon-700">{l.listingTitle}</Link> : "Listing removed"}</dd>
            </dl>
            {l.contactHidden && (l.email || l.mobile) && (
              <form action={reveal} className="mt-4 flex flex-wrap items-center gap-3">
                <Hidden id={l.id} back={back} />
                <button className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold text-sea-900 ring-1 ring-line hover:bg-mist"><Eye className="size-4" />Show contact details</button>
                <span className="text-xs text-ink-soft">This is someone else&apos;s lead. Viewing the details is recorded in its history.</span>
              </form>
            )}
            {l.message && <p className="mt-4 whitespace-pre-line break-words rounded-xl bg-mist p-3 text-sm text-ink">{l.message}</p>}
          </section>

          <section className={box} aria-labelledby="hist-h">
            <h2 id="hist-h" className="font-bold text-sea-950">History</h2>
            <ol className="mt-3 space-y-2.5 text-sm">
              {l.events.map((e) => (
                <li key={e.id} className="flex flex-wrap gap-x-3">
                  <span className="w-36 shrink-0 text-xs text-ink-soft">{when(e.createdAt)}</span>
                  <span className="min-w-0 flex-1 break-words text-ink">{describe(e)}</span>
                  <span className="text-xs text-ink-soft">{e.actorName ?? (e.actor?.startsWith("admin:") ? "Admin" : e.actor ? "Agent" : "Website")}</span>
                </li>
              ))}
              <li className="flex flex-wrap gap-x-3">
                <span className="w-36 shrink-0 text-xs text-ink-soft">{when(l.createdAt)}</span>
                <span className="flex-1 text-ink">Lead received ({CHANNEL_LABEL[l.channel] ?? l.channel}){l.consentAt ? ", contact agreed on the form" : ""}</span>
              </li>
            </ol>
            <form action={note} className="mt-4 flex flex-wrap gap-2">
              <Hidden id={l.id} back={back} />
              <label className="sr-only" htmlFor="note">Add a note</label>
              <input id="note" name="text" maxLength={2000} placeholder="Add a note (call outcome, next step…)" className="min-w-0 flex-1 basis-60 rounded-full border border-line px-4 py-1.5 text-sm" />
              <button className={btn}>Add note</button>
            </form>
          </section>
        </div>

        <div className="space-y-4">
          <section className={box} aria-labelledby="stage-h">
            <h2 id="stage-h" className="font-bold text-sea-950">Stage</h2>
            <form action={moveStage} className="mt-3 flex gap-2">
              <Hidden id={l.id} back={back} />
              <select name="stage" defaultValue={stage} aria-label="Stage" className="min-w-0 flex-1 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <button className={btn}>Move</button>
            </form>
            {!l.firstReplyAt ? (
              <form action={replied} className="mt-3">
                <Hidden id={l.id} back={back} />
                <button className="text-sm font-semibold text-sea-900 underline">I&apos;ve replied to the buyer</button>
                {deadline.kind === "due" && <span className="ml-2 text-xs text-ink-soft">{deadline.hoursLeft} h left to reply</span>}
              </form>
            ) : (
              <p className="mt-3 text-xs text-ink-soft">First reply {when(l.firstReplyAt)}</p>
            )}

            {l.canAssign && (
              <form action={reassign} className="mt-5 border-t border-line pt-4">
                <Hidden id={l.id} back={back} />
                <label htmlFor="agentId" className="text-sm font-semibold text-sea-950">Responsible agent</label>
                <div className="mt-2 flex gap-2">
                  <select id="agentId" name="agentId" defaultValue={l.responsibleId} className="min-w-0 flex-1 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
                    {l.assignable.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <button className={btn}>Assign</button>
                </div>
              </form>
            )}
          </section>

          <details className={`${box} group`} open={!!complaintOpen}>
            <summary className="cursor-pointer list-none font-bold text-sea-950 marker:hidden">
              More <span className="font-normal text-ink-soft">· rating{l.rating ? ` ${l.rating}/5` : ""} and complaints{complaintOpen ? " (1 open)" : ""}</span>
            </summary>

            <div className="mt-4 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-sea-950">Rating after viewing</h2>
                {RATABLE_STAGES.includes(stage) ? (
                  <form action={rating} className="mt-2 flex gap-2">
                    <Hidden id={l.id} back={back} />
                    <select name="rating" defaultValue={l.rating ?? ""} aria-label="Rating" className="min-w-0 flex-1 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
                      <option value="" disabled>Choose 1–5</option>
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} — {["", "Poor", "Fair", "Good", "Very good", "Excellent"][n]}</option>)}
                    </select>
                    <button className={btn}>Save</button>
                  </form>
                ) : (
                  <p className="mt-1 text-sm text-ink-soft">Available from the viewing on.</p>
                )}
              </div>

              <div>
                <h2 className="text-sm font-semibold text-sea-950">Complaint</h2>
                {complaintOpen ? (
                  <>
                    <p className="mt-1 text-sm text-ink">{l.complaintNote}</p>
                    <p className="mt-1 text-xs font-semibold text-rose-700">Opened {when(l.complaintAt!)} · answer within {COMPLAINT_WITHIN_WORKING_DAYS} working days</p>
                    <form action={resolve} className="mt-2 space-y-2">
                      <Hidden id={l.id} back={back} />
                      <textarea name="text" required maxLength={2000} rows={2} aria-label="How it was resolved" placeholder="How it was resolved" className="w-full rounded-xl border border-line px-3 py-2 text-sm" />
                      <button className={btn}>Close complaint</button>
                    </form>
                  </>
                ) : (
                  <>
                    {l.complaintResolvedAt && <p className="mt-1 text-xs text-ink-soft">Last complaint closed {when(l.complaintResolvedAt)}: {l.complaintResolution}</p>}
                    <form action={complaint} className="mt-2 space-y-2">
                      <Hidden id={l.id} back={back} />
                      <textarea name="text" required maxLength={2000} rows={2} aria-label="Complaint" placeholder="Buyer's complaint, in their words" className="w-full rounded-xl border border-line px-3 py-2 text-sm" />
                      <button className="rounded-full px-4 py-1.5 text-sm font-semibold text-sea-900 ring-1 ring-line hover:bg-mist">Record complaint</button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </details>
        </div>
      </div>
    </>
  );
}

export default function LeadPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  if (SAMPLE_DATA) redirect("/dashboard");
  return (
    <div className="bg-mist/60">
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <Link href="/dashboard/leads" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sea-900 hover:text-lagoon-700">
          <ArrowLeft className="size-4" /> Leads
        </Link>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-mist" />}>
          <Lead {...props} />
        </Suspense>
      </div>
    </div>
  );
}
