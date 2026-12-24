import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { crmEnabled } from "@/lib/server/crm/connection";
import { sendLeads } from "@/lib/server/crm/leads";
import { syncAll } from "@/lib/server/crm/sync";
import { log } from "@/lib/server/request";

/**
 * Exchanges listings and inquiries with the CRM. Called every 5 minutes by the
 * database (prisma/sql/crm-sync-job.sql) and nightly by Vercel, both with
 * "Authorization: Bearer $CRON_SECRET". Returns and logs counts only.
 */
export const maxDuration = 60;

function authorized(req: Request): boolean {
  const a = Buffer.from(req.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  await connection();
  if (!process.env.CRON_SECRET) return Response.json({ error: "Not configured." }, { status: 503 });
  if (!authorized(req)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  if (!crmEnabled()) return Response.json({ skipped: "no CRM" });
  try {
    // Inquiries first: a buyer is waiting. Reading listings then has the rest of the minute
    const leads = await sendLeads(null, Date.now() + 15_000);
    const { changed, ...listings } = await syncAll(Date.now() + 25_000);
    if (changed) revalidateTag("listings", { expire: 0 });
    return Response.json({ leads, ...listings }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    log("error", "crm.run_failed", { error: e instanceof Error ? e.message : "unknown" });
    return Response.json({ error: "The run failed." }, { status: 500 });
  }
}
