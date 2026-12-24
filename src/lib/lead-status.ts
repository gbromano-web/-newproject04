/**
 * Lead statuses shown in the agent dashboard's inquiries list. Older rows that
 * used retired statuses show as the nearest one.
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
export const isStage = (v: unknown): v is StageId => typeof v === "string" && (STAGE_IDS as string[]).includes(v);

/** Statuses that were retired show as the nearest current one. */
const LEGACY: Record<string, StageId> = {
  ASSIGNED: "NEW",
  UNREACHABLE: "CONTACTED",
  QUALIFIED: "CONTACTED",
  SITE_VIEWING_SCHEDULED: "MEETING",
  BRIEFING_DONE: "MEETING",
  RESERVED: "OFFER",
};
export const stageOf = (status: string): StageId => LEGACY[status] ?? (isStage(status) ? status : "NEW");
