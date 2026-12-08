"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isStage } from "@/lib/crm";
import { getSession } from "@/lib/server/agent-session";
import { db } from "@/lib/server/db";
import { log } from "@/lib/server/request";
import {
  CrmError, addNote, assign, changeStage, closeDataRequest, createDataRequest, eraseLeadsFor, markReplied, openComplaint,
  rate, resolveComplaint, revealContact, viewerOf, type Viewer,
} from "@/lib/server/crm";

const field = (f: FormData, k: string, max = 254) => String(f.get(k) ?? "").trim().slice(0, max);
const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;

async function viewer(): Promise<Viewer> {
  const session = await getSession();
  if (!session || !db()) redirect("/agent/sign-in?next=/dashboard/leads");
  const v = await viewerOf(session);
  if (!v) redirect("/dashboard");
  return v;
}

/** Only same-site CRM paths are returned to after a change. */
const back = (f: FormData, fallback: string) => {
  const to = field(f, "back", 300);
  return to.startsWith("/dashboard/leads") || to.startsWith("/admin/data-requests") ? to : fallback;
};
const withMsg = (to: string, key: "ok" | "err", msg: string) => `${to}${to.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;

/** Runs one change; a refused change comes back as a message on the page, never as a crash. */
async function run(f: FormData, fallback: string, ok: string, fn: (v: Viewer) => Promise<unknown>) {
  const v = await viewer();
  const to = back(f, fallback);
  try {
    await fn(v);
  } catch (e) {
    if (e instanceof CrmError) redirect(withMsg(to, "err", e.message));
    log("error", "crm.action_failed", { error: e instanceof Error ? e.name : "unknown" });
    redirect(withMsg(to, "err", "That didn't save. Please try again."));
  }
  // Concrete paths only: revalidating the whole /dashboard/leads layout makes Next rebuild the
  // [id] route's shell, which can't be prerendered (the header reads the URL)
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/leads");
  revalidatePath(to.split("?")[0]);
  redirect(ok ? withMsg(to, "ok", ok) : to);
}

const leadId = (f: FormData) => field(f, "leadId", 64);

export async function moveStage(f: FormData) {
  const stage = field(f, "stage", 32);
  await run(f, "/dashboard/leads", "", (v) => {
    if (!isStage(stage)) throw new CrmError("Choose a stage.");
    return changeStage(v, leadId(f), stage);
  });
}

export async function replied(f: FormData) {
  await run(f, `/dashboard/leads/${leadId(f)}`, "Marked as replied.", (v) => markReplied(v, leadId(f)));
}

export async function reassign(f: FormData) {
  await run(f, `/dashboard/leads/${leadId(f)}`, "Lead reassigned.", (v) => assign(v, leadId(f), field(f, "agentId", 64)));
}

export async function note(f: FormData) {
  const text = field(f, "text", 2000);
  await run(f, `/dashboard/leads/${leadId(f)}`, "Note added.", (v) => {
    if (!text) throw new CrmError("Write a note first.");
    return addNote(v, leadId(f), text);
  });
}

export async function rating(f: FormData) {
  const n = Number(field(f, "rating", 1));
  await run(f, `/dashboard/leads/${leadId(f)}`, "Rating saved.", (v) => {
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new CrmError("Choose a rating from 1 to 5.");
    return rate(v, leadId(f), n);
  });
}

export async function complaint(f: FormData) {
  const text = field(f, "text", 2000);
  await run(f, `/dashboard/leads/${leadId(f)}`, "Complaint recorded. Reply within 5 working days.", (v) => {
    if (!text) throw new CrmError("Describe the complaint.");
    return openComplaint(v, leadId(f), text);
  });
}

export async function resolve(f: FormData) {
  const text = field(f, "text", 2000);
  await run(f, `/dashboard/leads/${leadId(f)}`, "Complaint closed.", (v) => {
    if (!text) throw new CrmError("Say how it was resolved.");
    return resolveComplaint(v, leadId(f), text);
  });
}

export async function reveal(f: FormData) {
  await run(f, `/dashboard/leads/${leadId(f)}`, "Contact details shown for 10 minutes. This was recorded.", (v) => revealContact(v, leadId(f)));
}

// ─── Data requests (admin) ────────────────────────────────────────────────

const KINDS = ["ACCESS", "CORRECTION", "ERASURE", "OBJECTION"];

export async function logDataRequest(f: FormData) {
  const kind = field(f, "kind", 16);
  const email = field(f, "email").toLowerCase();
  const text = field(f, "note", 2000) || null;
  await run(f, "/admin/data-requests", "Request logged.", (v) => {
    if (!KINDS.includes(kind)) throw new CrmError("Choose the kind of request.");
    if (!EMAIL.test(email)) throw new CrmError("Enter the person's email.");
    return createDataRequest(v, kind, email, text);
  });
}

export async function eraseForRequest(f: FormData) {
  if (field(f, "confirm", 8) !== "ERASE") {
    redirect(withMsg("/admin/data-requests", "err", "Type ERASE to confirm. Erasing can't be undone."));
  }
  await run(f, "/admin/data-requests", "Details erased and the request closed.", (v) => eraseLeadsFor(v, field(f, "id", 64)));
}

export async function closeRequest(f: FormData) {
  const status = field(f, "status", 8) === "REFUSED" ? "REFUSED" : "DONE";
  const text = field(f, "resolution", 2000);
  await run(f, "/admin/data-requests", "Request closed.", (v) => {
    if (!text) throw new CrmError("Say what was done (or why it was refused).");
    return closeDataRequest(v, field(f, "id", 64), status, text);
  });
}
