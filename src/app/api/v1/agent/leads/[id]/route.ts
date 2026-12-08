import { CHANNEL_LABEL, STAGES, contactPermission, isStage, replyDeadline, stageLabel, stageOf } from "@/lib/crm";
import { appViewer, json, refuse } from "@/lib/server/app-auth";
import { CrmError, addNote, assign, changeStage, getLead, markReplied, revealContact, type LeadDetail, type Viewer } from "@/lib/server/crm";
import { log } from "@/lib/server/request";

const describe = (type: string, d: Record<string, unknown> | null) => {
  switch (type) {
    case "stage_changed": return `Stage: ${stageLabel(String(d?.from))} → ${stageLabel(String(d?.to))}`;
    case "replied": return "First reply to the buyer";
    case "assigned": return "Reassigned";
    case "note": return `Note: ${d?.text}`;
    case "rated": return `Rated ${d?.rating}/5`;
    case "complaint_opened": return `Complaint: ${d?.note}`;
    case "complaint_resolved": return `Complaint closed: ${d?.resolution}`;
    case "contact_revealed": return "Contact details viewed";
    default: return type.replace(/_/g, " ");
  }
};

function view(l: LeadDetail) {
  return {
    id: l.id, name: l.name, email: l.email, mobile: l.mobile, contactHidden: l.contactHidden,
    channel: l.channel, channelLabel: CHANNEL_LABEL[l.channel] ?? l.channel, stage: stageOf(l.status), message: l.message,
    createdAt: l.createdAt, firstReplyAt: l.firstReplyAt, lastActivityAt: l.lastActivityAt, listingTitle: l.listingTitle, listingSlug: l.listingSlug,
    responsibleId: l.responsibleId, responsible: l.responsibleName, rating: l.rating, complaintOpen: l.complaintOpen,
    deadline: replyDeadline(l), permission: contactPermission(l),
    canAssign: l.canAssign, assignable: l.assignable, stages: STAGES.map((s) => ({ id: s.id, label: s.label })),
    history: l.events.map((e) => ({ id: e.id, at: e.createdAt, text: describe(e.type, e.data), by: e.actorName ?? (e.actor?.startsWith("admin:") ? "Admin" : "Agent") })),
  };
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const a = await appViewer(req);
  if ("response" in a) return a.response;
  const lead = await getLead(a.viewer, (await params).id.slice(0, 64));
  return lead ? json({ lead: view(lead) }) : refuse(404, "That lead could not be found.");
}

/** POST { action: "stage", stage } | { action: "replied" } | { action: "note", text } | { action: "reveal" } | { action: "assign", agentId } */
export async function POST(req: Request, { params }: Ctx) {
  const a = await appViewer(req);
  if ("response" in a) return a.response;
  const id = (await params).id.slice(0, 64);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const v: Viewer = a.viewer;
  try {
    switch (body?.action) {
      case "stage":
        if (!isStage(body.stage)) return refuse(400, "Choose a stage.");
        await changeStage(v, id, body.stage);
        break;
      case "replied":
        await markReplied(v, id);
        break;
      case "note": {
        const text = typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
        if (!text) return refuse(400, "Write a note first.");
        await addNote(v, id, text);
        break;
      }
      case "reveal":
        await revealContact(v, id);
        break;
      case "assign":
        if (typeof body.agentId !== "string") return refuse(400, "Choose an agent.");
        await assign(v, id, body.agentId.slice(0, 64));
        break;
      default:
        return refuse(400, "Unknown action.");
    }
  } catch (e) {
    if (e instanceof CrmError) return refuse(e.message.includes("could not be found") ? 404 : 403, e.message);
    log("error", "crm.action_failed", { via: "app", error: e instanceof Error ? e.name : "unknown" });
    return refuse(500, "That didn't save. Please try again.");
  }
  const lead = await getLead(v, id);
  return lead ? json({ lead: view(lead) }) : refuse(404, "That lead could not be found.");
}
