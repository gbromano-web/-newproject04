import "server-only";
import { NextResponse } from "next/server";
import { getSession } from "../agent-session";
import { rateLimit } from "../request";
import { crmEnabled } from "./connection";

/** Holds the secret of a connection that has started. Only sent to the pages under /dashboard/crm. */
export const VERIFIER_COOKIE = "gsp_crm";
export const VERIFIER_OPTIONS = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/dashboard/crm", maxAge: 15 * 60 };

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Back to the page about the CRM. Messages are chosen there by name, so a link cannot put its own words on the page. */
export function toCrmPage(problem?: string) {
  const res = NextResponse.redirect(`${site()}/dashboard/crm${problem ? `?problem=${problem}` : ""}`, 303);
  res.headers.set("cache-control", "no-store");
  return res;
}

/** The agent who may connect: signed in, with a checked licence. */
export async function connectingAgent(): Promise<{ agent: { id: string; licenseType: string } } | { problem: string }> {
  const agent = (await getSession())?.agent;
  if (!agent || !crmEnabled()) return { problem: "off" };
  if (agent.verification !== "VERIFIED") return { problem: "licence" };
  if (!(await rateLimit(`crm:${agent.id}`, 20, 10 * 60_000)).ok) return { problem: "busy" };
  return { agent };
}
