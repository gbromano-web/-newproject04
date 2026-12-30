import { UK_LIVE } from "@/lib/markets";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { formToken } from "@/lib/server/form-token";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: "Create an agent account" };

/** Rendered per request: the form carries a signed timestamp used to spot bots. */
async function Form() {
  await connection();
  return <SignUpForm token={formToken("signup")} />;
}

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-bold text-sea-950">Create an agent account</h1>
      {SAMPLE_DATA ? (
        <p className="mt-3 text-sm text-ink-soft">
          Agent accounts open when real listings go live. Until then, the <Link href="/dashboard" prefetch={false} className="font-semibold text-sea-900 underline">sample dashboard</Link> shows what agents will see.
        </p>
      ) : (
        <>
          <p className="mt-1.5 mb-6 text-sm text-ink-soft">
            For brokers and agents in the Philippines, the UAE, Thailand{UK_LIVE ? ", Malaysia and the UK" : " and Malaysia"}. After you confirm your email, we check your licence or registration and email you when your account is active.{" "}
            Starting is free, with 25 live listings during the launch offer: <Link href="/pricing" className="font-semibold text-sea-900 underline">see plans</Link>.
          </p>
          <Suspense fallback={<div className="h-[56rem]" />}>
            <Form />
          </Suspense>
        </>
      )}
    </>
  );
}
