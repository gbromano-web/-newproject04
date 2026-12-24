import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession, supabaseServer } from "@/lib/server/agent-session";
import { ConsentForm } from "./consent-form";

export const metadata: Metadata = { title: "Sign in to the CRM", robots: { index: false, follow: false } };

type Params = Promise<Record<string, string | string[] | undefined>>;

/**
 * Signing in to the CRM with a Go Search Property account. The CRM's Auth server
 * sends people here (Supabase > Authentication > OAuth Server, playbook 3.25).
 * They confirm once; later visits pass straight through.
 */
async function Consent({ searchParams }: { searchParams: Params }) {
  const id = String((await searchParams).authorization_id ?? "");
  const session = await getSession();
  if (!session) redirect("/agent/sign-in");
  const sb = await supabaseServer();
  const { data } = sb && /^[\w-]{1,100}$/.test(id) ? await sb.auth.oauth.getAuthorizationDetails(id) : { data: null };
  if (data && "redirect_url" in data) redirect(data.redirect_url);
  if (!data) {
    return (
      <>
        <h1 className="text-2xl font-bold text-sea-950">This sign-in has expired</h1>
        <p className="mt-3 text-sm text-ink-soft">Go back to the page you came from and start again.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-bold text-sea-950">Sign in to {data.client.name}</h1>
      <p className="mt-3 text-sm text-ink-soft">
        You continue as <span className="font-semibold text-ink">{session.email}</span>. {data.client.name} gets your name and email address, not your password.
      </p>
      <ConsentForm id={id} app={data.client.name} />
    </>
  );
}

export default function ConsentPage(props: { searchParams: Params }) {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <Consent searchParams={props.searchParams} />
    </Suspense>
  );
}
