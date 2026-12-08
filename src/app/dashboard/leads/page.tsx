import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ArrowLeft, Download, KanbanSquare, List, Search, ShieldCheck, Star } from "lucide-react";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { CHANNEL_LABEL, STAGES, contactPermission, isStage, replyDeadline, stageOf, type StageId } from "@/lib/crm";
import { getSession } from "@/lib/server/agent-session";
import { listLeads, viewerOf, type LeadRow, type Scope } from "@/lib/server/crm";
import { moveStage } from "./actions";

export const metadata: Metadata = { title: "Leads", robots: { index: false, follow: false } };

type Params = { scope?: string; stage?: string; q?: string; view?: string; sort?: string; ok?: string; err?: string };

const SCOPE_LABEL: Record<Scope, string> = { agent: "Agent", team: "Team lead", admin: "Admin" };
const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" }).format(d);

function href(p: Params, change: Partial<Params>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...p, ok: undefined, err: undefined, ...change })) if (v) q.set(k, v);
  const s = q.toString();
  return `/dashboard/leads${s ? `?${s}` : ""}`;
}

function Deadline({ l }: { l: LeadRow }) {
  const d = replyDeadline(l);
  if (d.kind === "replied") return <span className="text-xs text-ink-soft">Replied</span>;
  if (d.kind === "none") return <span className="text-xs text-ink-soft">—</span>;
  if (d.kind === "late") return <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">Late — reply now</span>;
  return <span className={`text-xs font-semibold ${d.hoursLeft <= 4 ? "text-mango-700" : "text-ink"}`}>{d.hoursLeft} h left</span>;
}

function Contact({ l }: { l: LeadRow }) {
  if (!l.email && !l.mobile) return null;
  return (
    <p className="text-xs text-ink-soft">
      {[l.email, l.mobile].filter(Boolean).join(" · ")}
      {l.contactHidden && <span className="sr-only"> (hidden)</span>}
    </p>
  );
}

function StageMove({ l, back }: { l: LeadRow; back: string }) {
  return (
    <form action={moveStage} className="flex items-center gap-1.5">
      <input type="hidden" name="leadId" value={l.id} />
      <input type="hidden" name="back" value={back} />
      <select name="stage" defaultValue={stageOf(l.status)} aria-label={`Stage of ${l.name ?? "lead"}`} className="rounded-full border border-line bg-white px-2 py-1 text-xs font-semibold text-ink">
        {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
      <button className="rounded-full bg-sea-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sea-800">Move</button>
    </form>
  );
}

async function Leads({ searchParams }: { searchParams: Promise<Params> }) {
  const session = await getSession();
  if (!session) redirect("/agent/sign-in?next=/dashboard/leads");
  const v = await viewerOf(session);
  if (!v) redirect("/dashboard");
  const p = await searchParams;
  const scope: Scope = v.scopes.includes(p.scope as Scope) ? (p.scope as Scope) : v.scopes[0];
  const stage = isStage(p.stage) ? (p.stage as StageId) : undefined;
  const q = (p.q ?? "").trim().slice(0, 100);
  const view = p.view === "kanban" ? "kanban" : "list";
  const { rows, byStage, total } = await listLeads(v, { scope, stage, q: q || undefined, sort: p.sort === "created" ? "created" : "activity" });
  const late = rows.filter((l) => replyDeadline(l).kind === "late").length;
  const current = { ...p, scope, view, q: q || undefined };
  const back = href(current, {});

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-sea-950 sm:text-[32px]">Leads</h1>
          <p className="mt-1 text-sm text-ink-soft">{total} {total === 1 ? "lead" : "leads"}{late > 0 && <> · <span className="font-semibold text-rose-700">{late} waiting too long for a reply</span></>}</p>
        </div>
        {v.scopes.length > 1 && (
          <nav aria-label="Viewing as" className="flex items-center gap-1 rounded-full bg-white p-1 text-sm ring-1 ring-line">
            <span className="px-2 text-xs text-ink-soft">Viewing as</span>
            {v.scopes.map((s) => (
              <Link key={s} href={href({ view }, { scope: s })} aria-current={s === scope ? "page" : undefined}
                className={`rounded-full px-3 py-1 font-semibold ${s === scope ? "bg-sea-900 text-white" : "text-sea-900 hover:bg-mist"}`}>{SCOPE_LABEL[s]}</Link>
            ))}
          </nav>
        )}
      </div>

      {p.ok && <p role="status" className="mt-4 rounded-2xl bg-lagoon-50 px-4 py-3 text-sm text-lagoon-800 ring-1 ring-lagoon-600/20">{p.ok}</p>}
      {p.err && <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-mango-300/20 px-4 py-3 text-sm text-mango-700 ring-1 ring-mango-300"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{p.err}</p>}

      <section aria-label="Our promise" className="mt-5 flex items-start gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-lagoon-700" />
        <div>
          <p className="font-semibold text-sea-950">Our promise to buyers</p>
          <p className="mt-0.5 text-ink-soft">
            We reply to every inquiry within 24 hours, contact buyers only with their agreement, keep a history of every change, answer complaints within 5 working days,
            and handle requests to see, correct or erase personal data within 15 days.
          </p>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <form className="relative min-w-0 flex-1 basis-64" action="/dashboard/leads">
          <input type="hidden" name="scope" value={scope} />
          <input type="hidden" name="view" value={view} />
          {stage && <input type="hidden" name="stage" value={stage} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <input name="q" defaultValue={q} placeholder="Search name, email, phone, listing or agent" aria-label="Search leads"
            className="w-full rounded-full border border-line bg-white py-2 pl-9 pr-4 text-sm" />
        </form>
        <div className="flex items-center gap-1 rounded-full bg-white p-1 ring-1 ring-line">
          <Link href={href(current, { view: "list" })} aria-current={view === "list" ? "page" : undefined} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${view === "list" ? "bg-sea-900 text-white" : "text-sea-900"}`}><List className="size-4" />List</Link>
          <Link href={href(current, { view: "kanban" })} aria-current={view === "kanban" ? "page" : undefined} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${view === "kanban" ? "bg-sea-900 text-white" : "text-sea-900"}`}><KanbanSquare className="size-4" />Kanban</Link>
        </div>
        {scope !== "agent" && (
          <a href={`/dashboard/leads/export?scope=${scope}`} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-sea-900 ring-1 ring-line hover:bg-white">
            <Download className="size-4" /> Export with history
          </a>
        )}
      </div>

      <nav aria-label="Stages" className="mt-4 flex flex-wrap gap-2">
        <Link href={href(current, { stage: undefined })} aria-current={!stage ? "page" : undefined}
          className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${!stage ? "bg-sea-900 text-white ring-sea-900" : "bg-white text-ink ring-line"}`}>All {total}</Link>
        {STAGES.map((s) => (
          <Link key={s.id} href={href(current, { stage: s.id })} aria-current={stage === s.id ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${stage === s.id ? "bg-sea-900 text-white ring-sea-900" : "bg-white text-ink ring-line"}`}>
            <span className={`size-2 rounded-full ${s.dot}`} aria-hidden />{s.label} {byStage[s.id] ?? 0}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-ink-soft ring-1 ring-line">
          {q || stage ? "No leads match." : "No leads yet. Inquiries from your listings appear here as soon as a buyer sends one."}
        </p>
      ) : view === "list" ? (
        <div className="mt-5 overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="border-b border-line bg-mist text-left text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Lead</th>
                <th className="px-3 py-2.5 font-semibold">Stage</th>
                <th className="px-3 py-2.5 font-semibold">Source</th>
                <th className="px-3 py-2.5 font-semibold">Listing</th>
                <th className="px-3 py-2.5 font-semibold">Responsible</th>
                <th className="px-3 py-2.5 font-semibold">OK to contact</th>
                <th className="px-3 py-2.5 font-semibold">Reply deadline</th>
                <th className="px-3 py-2.5 font-semibold">Last activity</th>
                <th className="px-4 py-2.5 font-semibold">Rating after briefing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((l) => {
                const perm = contactPermission(l);
                return (
                  <tr key={l.id} className="align-top">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/leads/${l.id}`} className="font-semibold text-sea-900 hover:text-lagoon-700">{l.name ?? `${CHANNEL_LABEL[l.channel] ?? l.channel} lead`}</Link>
                      <Contact l={l} />
                      {l.complaintOpen && <p className="mt-1 text-xs font-semibold text-rose-700">Complaint open</p>}
                    </td>
                    <td className="px-3 py-3"><StageMove l={l} back={back} /></td>
                    <td className="px-3 py-3 text-ink">{CHANNEL_LABEL[l.channel] ?? l.channel}</td>
                    <td className="px-3 py-3">{l.listingSlug ? <Link href={`/property/${l.listingSlug}`} className="text-ink hover:text-lagoon-700">{l.listingTitle}</Link> : <span className="text-ink-soft">Listing removed</span>}</td>
                    <td className="px-3 py-3 text-ink">{l.responsibleName}</td>
                    <td className="px-3 py-3"><span className={`text-xs ${perm.ok ? "text-lagoon-800" : "font-semibold text-rose-700"}`}>{perm.label}</span></td>
                    <td className="px-3 py-3"><Deadline l={l} /></td>
                    <td className="px-3 py-3 text-xs text-ink-soft">{when(l.lastActivityAt)}</td>
                    <td className="px-4 py-3">{l.rating ? <span className="flex items-center gap-1 text-xs font-semibold text-ink"><Star className="size-3.5 fill-mango-500 text-mango-500" />{l.rating}/5</span> : <span className="text-xs text-ink-soft">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-5 flex gap-3 overflow-x-auto pb-3">
          {STAGES.filter((s) => !stage || s.id === stage).map((s) => {
            const col = rows.filter((l) => stageOf(l.status) === s.id);
            return (
              <section key={s.id} aria-label={s.label} className="w-72 shrink-0 rounded-2xl bg-mist p-3">
                <h2 className="flex items-center gap-2 px-1 text-sm font-bold text-sea-950"><span className={`size-2 rounded-full ${s.dot}`} aria-hidden />{s.label}<span className="ml-auto text-xs font-semibold text-ink-soft">{col.length}</span></h2>
                <ul className="mt-2 space-y-2">
                  {col.map((l) => (
                    <li key={l.id} className="rounded-xl bg-white p-3 ring-1 ring-line">
                      <Link href={`/dashboard/leads/${l.id}`} className="text-sm font-semibold text-sea-900 hover:text-lagoon-700">{l.name ?? `${CHANNEL_LABEL[l.channel] ?? l.channel} lead`}</Link>
                      <p className="text-xs text-ink-soft">{l.listingTitle ?? "Listing removed"} · {l.responsibleName}</p>
                      <div className="mt-1.5"><Deadline l={l} /></div>
                      <div className="mt-2"><StageMove l={l} back={back} /></div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function LeadsPage({ searchParams }: { searchParams: Promise<Params> }) {
  if (SAMPLE_DATA) redirect("/dashboard");
  return (
    <div className="bg-mist/60">
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-sea-900 hover:text-lagoon-700">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-mist" />}>
          <Leads searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
