"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getSession } from "@/lib/server/agent-session";
import { connectionOf, crmEnabled, disconnect } from "@/lib/server/crm/connection";
import { sendLeads } from "@/lib/server/crm/leads";
import { syncConnection } from "@/lib/server/crm/sync";
import { log, rateLimit } from "@/lib/server/request";

/** The agent comes from the verified session, never from the form. */

export type CrmState = { error?: string; ok?: string };

const SIGNED_OUT = "Your session has ended. Sign in again.";

function refresh() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/crm");
}

export async function syncNow(): Promise<CrmState> {
  const agent = (await getSession())?.agent;
  if (!agent || !crmEnabled()) return { error: SIGNED_OUT };
  if (!(await rateLimit(`crm:${agent.id}`, 20, 10 * 60_000)).ok) return { error: "Too many tries. Please wait a few minutes." };
  const connection = await connectionOf(agent.id);
  if (!connection) return { error: "No CRM is connected." };
  await sendLeads(null, Date.now() + 5_000);
  const result = await syncConnection(connection.id, Date.now() + 20_000);
  if (result?.changed) updateTag("listings");
  refresh();
  if (!result) return { ok: "An update is already running. Look again in a minute." };
  // The page shows the problem itself
  if (result.error) return {};
  return { ok: result.read === 0 ? "Everything is up to date." : `${result.read} ${result.read === 1 ? "listing" : "listings"} read from the CRM.` };
}

export async function disconnectCrm(): Promise<CrmState> {
  const agent = (await getSession())?.agent;
  if (!agent) return { error: SIGNED_OUT };
  if (await disconnect(agent.id)) log("info", "crm.disconnected", { agentId: agent.id });
  refresh();
  return { ok: "Disconnected. Your listings stay on the site, and you can edit them here again." };
}
