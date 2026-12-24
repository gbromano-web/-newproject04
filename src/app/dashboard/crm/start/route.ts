import { NextResponse } from "next/server";
import { startConnection } from "@/lib/server/crm/connection";
import { VERIFIER_COOKIE, VERIFIER_OPTIONS, connectingAgent, toCrmPage } from "@/lib/server/crm/visitor";

/** Sends the agent to the CRM to choose a workspace and confirm. Also linked from the CRM's own settings. */
export async function GET() {
  const who = await connectingAgent();
  if ("problem" in who) return toCrmPage(who.problem);
  const { url, verifier } = startConnection();
  const res = NextResponse.redirect(url, 303);
  res.headers.set("cache-control", "no-store");
  res.cookies.set(VERIFIER_COOKIE, verifier, VERIFIER_OPTIONS);
  return res;
}
