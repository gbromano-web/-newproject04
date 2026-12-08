import { PIPELINE, contactPermission, isStage, replyDeadline, stageOf, type StageId } from "@/lib/crm";
import { appViewer, json } from "@/lib/server/app-auth";
import { listLeads, type LeadRow, type Scope } from "@/lib/server/crm";

/** What the app shows for a lead in a list: same rules as /dashboard/leads. */
const card = (l: LeadRow) => ({
  id: l.id, name: l.name, email: l.email, mobile: l.mobile, contactHidden: l.contactHidden, channel: l.channel,
  stage: stageOf(l.status), createdAt: l.createdAt, lastActivityAt: l.lastActivityAt, listingTitle: l.listingTitle,
  responsible: l.responsibleName, rating: l.rating, complaintOpen: l.complaintOpen,
  deadline: replyDeadline(l), permission: contactPermission(l),
});

/** GET (Bearer) ?scope=agent|team|admin&stage=&q= → the viewer's leads and stage counts. */
export async function GET(req: Request) {
  const a = await appViewer(req);
  if ("response" in a) return a.response;
  const { viewer } = a;
  const p = new URL(req.url).searchParams;
  const scope: Scope = viewer.scopes.includes(p.get("scope") as Scope) ? (p.get("scope") as Scope) : viewer.scopes[0];
  const stage = isStage(p.get("stage")) ? (p.get("stage") as StageId) : undefined;
  const q = (p.get("q") ?? "").trim().slice(0, 100) || undefined;
  const { rows, byStage, total } = await listLeads(viewer, { scope, stage, q });
  return json({
    scope, scopes: viewer.scopes, total,
    stages: PIPELINE.map((s) => ({ id: s.id, label: s.label, count: byStage[s.id] ?? 0 })),
    spam: byStage.SPAM ?? 0,
    leads: rows.slice(0, 200).map(card),
  });
}
