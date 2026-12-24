"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getSession } from "@/lib/server/agent-session";
import { connect, connectionOf, crmEnabled, disconnect } from "@/lib/server/crm/connection";
import { sendLeads } from "@/lib/server/crm/leads";
import { syncConnection } from "@/lib/server/crm/sync";
import { log, rateLimit } from "@/lib/server/request";

/** The agent comes from the verified session, never from the form. */

export type CrmState = { error?: string; ok?: string };

const SIGNED_OUT = "Your session has ended. Sign in again.";
const UNVERIFIED = "You can connect your CRM once your licence is verified.";
const TOO_MANY = "Too many tries. Please wait a few minutes.";

async function verifiedAgent() {
  const agent = (await getSession())?.agent;
  if (!agent || !crmEnabled()) return { error: SIGNED_OUT };
  if (agent.verification !== "VERIFIED") return { error: UNVERIFIED };
  if (!(await rateLimit(`crm:${agent.id}`, 20, 10 * 60_000)).ok) return { error: TOO_MANY };
  return { agent };
}

async function run(connectionId: string): Promise<CrmState> {
  const result = await syncConnection(connectionId, Date.now() + 20_000);
  if (result?.changed) updateTag("listings");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/crm");
  if (!result) return { ok: "An update is already running. Look again in a minute." };
  if (result.error) return { error: result.error };
  return { ok: result.read === 0 ? "Everything is up to date." : `${result.read} ${result.read === 1 ? "listing" : "listings"} read from the CRM.` };
}

export async function connectCrm(_: CrmState, form: FormData): Promise<CrmState> {
  const a = await verifiedAgent();
  if (!a.agent) return { error: a.error };
  const result = await connect(a.agent.id, String(form.get("key") ?? "").trim());
  if ("error" in result) return result;
  log("info", "crm.connected", { agentId: a.agent.id });
  return run(result.id);
}

export async function syncNow(): Promise<CrmState> {
  const a = await verifiedAgent();
  if (!a.agent) return { error: a.error };
  const connection = await connectionOf(a.agent.id);
  if (!connection) return { error: "No CRM is connected." };
  await sendLeads(null, Date.now() + 5_000);
  return run(connection.id);
}

export async function disconnectCrm(): Promise<CrmState> {
  const agent = (await getSession())?.agent;
  if (!agent) return { error: SIGNED_OUT };
  if (await disconnect(agent.id)) log("info", "crm.disconnected", { agentId: agent.id });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/crm");
  return { ok: "Disconnected. Your listings stay on the site, and you can edit them here again." };
}
