import { getSession } from "@/lib/server/agent-session";
import { CrmError, exportCsv, viewerOf, type Scope } from "@/lib/server/crm";
import { db } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/request";

/** CSV of a team's (or, for admins, every) lead with its change history. Each export is recorded. */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !db()) return new Response("Sign in first.", { status: 401 });
  const v = await viewerOf(session);
  if (!v) return new Response("Not allowed.", { status: 403 });
  const scope = new URL(req.url).searchParams.get("scope") as Scope;
  const limit = await rateLimit(`crm-export:${v.userId}`, 10, 60 * 60_000);
  if (!limit.ok) return new Response("Too many exports. Try again in an hour.", { status: 429 });
  try {
    const csv = await exportCsv(v, scope);
    const day = new Date().toISOString().slice(0, 10);
    return new Response(`﻿${csv}`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="leads-${scope}-${day}.csv"`,
        "cache-control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof CrmError) return new Response(e.message, { status: 403 });
    throw e;
  }
}
