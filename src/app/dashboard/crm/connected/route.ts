import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { finishConnection } from "@/lib/server/crm/connection";
import { syncConnection } from "@/lib/server/crm/sync";
import { VERIFIER_COOKIE, VERIFIER_OPTIONS, connectingAgent, toCrmPage } from "@/lib/server/crm/visitor";
import { countryOfLicence } from "@/lib/server/listing-editor";
import { log } from "@/lib/server/request";

export const maxDuration = 60;

const TOKEN = /^[\w-]{43}$/;

/** The agent comes back from the CRM with a one-time code. Without the cookie from /start it is worthless, so a link from someone else does nothing. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") ?? "";
  const verifier = req.cookies.get(VERIFIER_COOKIE)?.value ?? "";
  const back = (problem?: string) => {
    const res = toCrmPage(problem);
    res.cookies.set(VERIFIER_COOKIE, "", { ...VERIFIER_OPTIONS, maxAge: 0 });
    return res;
  };
  const who = await connectingAgent();
  if ("problem" in who) return back(who.problem);
  if (!TOKEN.test(code) || !TOKEN.test(verifier)) return back("late");
  const result = await finishConnection(who.agent.id, countryOfLicence(who.agent.licenseType), code, verifier);
  if ("problem" in result) return back(result.problem);
  log("info", "crm.connected", { agentId: who.agent.id });
  const sync = await syncConnection(result.id, Date.now() + 20_000);
  if (sync?.changed) revalidateTag("listings", { expire: 0 });
  return back();
}
