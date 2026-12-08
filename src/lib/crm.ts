/**
 * Leads CRM rules shared by the server and the browser: pipeline stages, how a
 * lead's reply deadline is worked out, and who may contact a buyer.
 * The practices follow common customer-service standards (reply within 24 hours,
 * contact only with consent, a change history, complaints answered within 5
 * working days); the site makes no certification claims.
 */

export const STAGES = [
  { id: "NEW", label: "New", dot: "bg-slate-400" },
  { id: "CONTACTED", label: "Contacted", dot: "bg-blue-500" },
  { id: "MEETING", label: "Viewing", dot: "bg-violet-500" },
  { id: "OFFER", label: "Offer", dot: "bg-amber-500" },
  { id: "WON", label: "Won", dot: "bg-green-600" },
  { id: "LOST", label: "Lost", dot: "bg-rose-500" },
  { id: "SPAM", label: "Spam", dot: "bg-zinc-400" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];
export const STAGE_IDS = STAGES.map((s) => s.id) as StageId[];
/** The pipeline shown as chips and Kanban columns; Spam is only offered in the Move menu. */
export const PIPELINE = STAGES.filter((s) => s.id !== "SPAM");
export const isStage = (v: unknown): v is StageId => typeof v === "string" && (STAGE_IDS as string[]).includes(v);

/**
 * Stages that were retired (older rows, and the 11-stage version of Dec 2026) show as the nearest one.
 * statusesOf() is the reverse, for filtering.
 */
const LEGACY: Record<string, StageId> = {
  ASSIGNED: "NEW",
  UNREACHABLE: "CONTACTED",
  QUALIFIED: "CONTACTED",
  SITE_VIEWING_SCHEDULED: "MEETING",
  BRIEFING_DONE: "MEETING",
  RESERVED: "OFFER",
};
export const stageOf = (status: string): StageId => LEGACY[status] ?? (isStage(status) ? status : "NEW");
export const statusesOf = (stage: StageId) => [stage, ...Object.keys(LEGACY).filter((k) => LEGACY[k] === stage)];
export const stageLabel = (status: string) => STAGES.find((s) => s.id === stageOf(status))!.label;

/** Stages that mean the buyer has heard back: moving a lead here records the first reply. */
export const REPLIED_STAGES: StageId[] = ["CONTACTED", "MEETING", "OFFER", "WON"];
/** A rating (1-5) is asked for from the viewing on. */
export const RATABLE_STAGES: StageId[] = ["MEETING", "OFFER", "WON", "LOST"];

export const CHANNEL_LABEL: Record<string, string> = {
  INQUIRY: "Inquiry form",
  SAMPLE_COMPUTATION: "Computation request",
  VIBER: "Viber",
  WHATSAPP: "WhatsApp",
  CALL: "Call",
  CALLBACK: "Callback",
  SMS: "SMS",
};

/** Only form leads get a reply deadline: chat and call leads are answered in the app the buyer chose. */
export const FORM_CHANNELS = ["INQUIRY", "SAMPLE_COMPUTATION"];
export const REPLY_WITHIN_HOURS = 24;
export const COMPLAINT_WITHIN_WORKING_DAYS = 5;

export type Deadline =
  | { kind: "replied" }
  | { kind: "due"; hoursLeft: number }
  | { kind: "late"; hoursLate: number }
  | { kind: "none" };

export function replyDeadline(l: { channel: string; createdAt: Date | string; firstReplyAt: Date | string | null; status: string }, now = new Date()): Deadline {
  if (l.firstReplyAt) return { kind: "replied" };
  if (!FORM_CHANNELS.includes(l.channel) || stageOf(l.status) === "SPAM") return { kind: "none" };
  const due = new Date(l.createdAt).getTime() + REPLY_WITHIN_HOURS * 3_600_000;
  const diff = (due - now.getTime()) / 3_600_000;
  return diff >= 0 ? { kind: "due", hoursLeft: Math.max(1, Math.ceil(diff)) } : { kind: "late", hoursLate: Math.floor(-diff) };
}

/** "OK to contact?": form leads ticked the consent box; chat and call leads started the conversation themselves. */
export function contactPermission(l: { channel: string; consentAt: Date | string | null; status: string; email: string | null; mobile: string | null }): { ok: boolean; label: string } {
  if (stageOf(l.status) === "SPAM") return { ok: false, label: "No (spam)" };
  if (FORM_CHANNELS.includes(l.channel)) {
    if (!l.email && !l.mobile) return { ok: false, label: "No (details erased)" };
    return l.consentAt ? { ok: true, label: "Yes, agreed on the form" } : { ok: false, label: "No consent recorded" };
  }
  return { ok: true, label: "Buyer started the chat" };
}

/** "s•••@gmail.com", "+63 917 ••• ••12": enough to recognise, not enough to use. */
export const maskEmail = (e: string | null) => {
  if (!e) return null;
  const [user, domain] = e.split("@");
  return `${user.slice(0, 1)}•••@${domain ?? ""}`;
};
export const maskPhone = (p: string | null) => (p ? `${p.slice(0, Math.min(6, p.length - 2))} ••• ••${p.slice(-2)}` : null);
