"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/server/agent-session";
import { log } from "@/lib/server/request";

/** The Auth server checks that the request belongs to the signed-in account, and knows where to go back to. */
export async function decide(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const id = String(form.get("id") ?? "");
  const sb = await supabaseServer();
  if (!sb || !/^[\w-]{1,100}$/.test(id)) return { error: "Please start again." };
  const allow = form.get("answer") === "allow";
  const { data, error } = allow ? await sb.auth.oauth.approveAuthorization(id) : await sb.auth.oauth.denyAuthorization(id);
  if (error || !data?.redirect_url) {
    log("warn", "oauth.decision_failed", { code: error?.code ?? null });
    return { error: "This sign-in has expired. Go back and start again." };
  }
  redirect(data.redirect_url);
}
