"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { PhoneInput } from "@/components/phone-input";
import { EMIRATE_REGULATORS } from "@/lib/uae/regulators";
import { LIVE_COUNTRIES, MARKETS, isLive, type CountryCode } from "@/lib/markets";
import { Message, PasswordFields, button, input, label } from "../forms";
import { signUp, type SignUpState } from "./actions";

const hint = "mt-1 block text-xs font-normal text-ink-soft";

export function SignUpForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});
  const v = state.values ?? {};
  const [country, setCountry] = useState<CountryCode>(isLive(v.country) ? v.country : "PH");
  const [licenseType, setLicenseType] = useState(v.licenseType === "REAL_ESTATE_SALESPERSON" ? "REAL_ESTATE_SALESPERSON" : "REAL_ESTATE_BROKER");
  const [emirate, setEmirate] = useState(v.emirate || "Dubai");
  const reg = EMIRATE_REGULATORS.find((e) => e.emirate === emirate);

  if (state.ok) {
    return (
      <div className="space-y-4">
        <Message state={state} />
        <p className="text-sm text-ink-soft">
          Wrong email? <Link href="/agent/sign-up" className="font-semibold text-sea-900 underline">Start again</Link>. Already confirmed?{" "}
          <Link href="/agent/sign-in" className="font-semibold text-sea-900 underline">Sign in</Link>.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate={false}>
      <Message state={state} />
      <input type="hidden" name="t" value={token} />
      {/* Bot trap: hidden from people and screen readers */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />

      <fieldset>
        <legend className={label}>Where do you work?</legend>
        <div className={`mt-1.5 grid gap-2 ${LIVE_COUNTRIES.length > 4 ? "grid-cols-3 sm:grid-cols-5" : LIVE_COUNTRIES.length > 3 ? "grid-cols-2 sm:grid-cols-4" : LIVE_COUNTRIES.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
          {LIVE_COUNTRIES.map((code) => [code, code === "AE" ? "UAE" : code === "GB" ? "UK" : MARKETS[code].name] as const).map(([code, name]) => (
            <label key={code} className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold ${country === code ? "border-sea-900 bg-sea-50 text-sea-950" : "border-line text-ink-soft"}`}>
              <input type="radio" name="country" value={code} checked={country === code} onChange={() => setCountry(code)} className="sr-only" />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={label}>
        Full name
        <input className={input} name="fullName" autoComplete="name" required maxLength={100} defaultValue={v.fullName} />
        <span className={hint}>As it appears on your licence or ID.</span>
      </label>
      <label className={label}>
        Email
        <input className={input} name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={v.email} />
      </label>
      <div className={label}>
        Mobile
        <PhoneInput key={country} name="mobile" defaultCountry={country} required inputClassName={input} />
      </div>

      {country === "PH" ? (
        <>
          <label className={label}>
            Licence
            <select className={input} name="licenseType" value={licenseType} onChange={(e) => setLicenseType(e.target.value)}>
              <option value="REAL_ESTATE_BROKER">Real estate broker (PRC)</option>
              <option value="REAL_ESTATE_SALESPERSON">Real estate salesperson (DHSUD)</option>
            </select>
          </label>
          {licenseType === "REAL_ESTATE_BROKER" ? (
            <label className={label}>
              PRC licence number
              <input className={input} name="prc" inputMode="numeric" required maxLength={7} defaultValue={v.prc} />
            </label>
          ) : (
            <>
              <label className={label}>
                DHSUD accreditation number
                <input className={input} name="dhsud" required maxLength={30} defaultValue={v.dhsud} />
              </label>
              <label className={label}>
                Supervising broker&apos;s PRC licence number
                <input className={input} name="supervisor" inputMode="numeric" required maxLength={7} defaultValue={v.supervisor} />
              </label>
            </>
          )}
        </>
      ) : country === "MY" ? (
        <>
          <label className={label}>
            BOVAEA registration number
            <input className={input} name="myAgentNo" maxLength={12} placeholder="REN 12345" defaultValue={v.myAgentNo} />
            <span className={hint}>Your REN, REA (E) or PEA number from your BOVAEA tag. It is shown on your listings, as the Board requires.</span>
          </label>
          <label className={label}>
            Firm registration number
            <input className={input} name="myFirmNo" maxLength={20} placeholder="E (1) 1234" defaultValue={v.myFirmNo} />
            <span className={hint}>The estate agency firm you work under, as registered with BOVAEA. We check both on the Board&apos;s register before your listings go live.</span>
          </label>
        </>
      ) : country === "GB" ? (
        <>
          <label className={label}>
            Redress scheme
            <select className={input} name="redress" defaultValue={v.redress || "TPO"}>
              <option value="TPO">The Property Ombudsman (TPO)</option>
              <option value="PRS">Property Redress Scheme</option>
            </select>
          </label>
          <label className={label}>
            Membership number
            <input className={input} name="redressNo" maxLength={20} defaultValue={v.redressNo} />
            <span className={hint}>Every UK estate agent, and every letting agent in England and Wales, must belong to one of these schemes. We check your membership on the scheme&apos;s register before your listings go live.</span>
          </label>
          <label className={label}>
            Scottish Letting Agent Register number <span className="font-normal text-ink-soft">(Scottish letting agents only)</span>
            <input className={input} name="larn" maxLength={12} placeholder="LARN1234567" defaultValue={v.larn} />
          </label>
        </>
      ) : country === "TH" ? (
        <>
          <label className={label}>
            Company registration number <span className="font-normal text-ink-soft">(if your agency is a company)</span>
            <input className={input} name="dbd" inputMode="numeric" maxLength={17} placeholder="13 digits" defaultValue={v.dbd} />
            <span className={hint}>The juristic person number from the Department of Business Development (DBD).</span>
          </label>
          <label className={label}>
            Real estate association membership <span className="font-normal text-ink-soft">(if you have one)</span>
            <input className={input} name="assoc" maxLength={40} placeholder="e.g. TREBA 1234" defaultValue={v.assoc} />
            <span className={hint}>Thailand has no licence for property agents, so we check one of these two before your listings go live. Give at least one.</span>
          </label>
        </>
      ) : country === "SA" ? (
        <label className={label}>
          REGA FAL licence number
          <input className={input} name="fal" inputMode="numeric" required maxLength={12} defaultValue={v.fal} />
          <span className={hint}>Your brokerage licence from the Real Estate General Authority (REGA). We check it with REGA before your listings go live.</span>
        </label>
      ) : (
        <>
          <label className={label}>
            Emirate where you are registered
            <select className={input} name="emirate" value={emirate} onChange={(e) => setEmirate(e.target.value)}>
              {EMIRATE_REGULATORS.map((e) => <option key={e.emirate} value={e.emirate}>{e.emirate}</option>)}
            </select>
          </label>
          <label className={label}>
            {reg?.numberLabel ?? "Broker registration number"}
            <input className={input} name="brn" inputMode="numeric" required maxLength={10} defaultValue={v.brn} />
          </label>
          <label className={label}>
            Brokerage office registration number {emirate === "Dubai" ? "(ORN)" : ""}
            <input className={input} name="orn" inputMode="numeric" required maxLength={10} defaultValue={v.orn} />
          </label>
        </>
      )}
      <label className={label}>
        Brokerage name <span className="font-normal text-ink-soft">(optional)</span>
        <input className={input} name="brokerage" autoComplete="organization" maxLength={120} defaultValue={v.brokerage} />
      </label>

      <PasswordFields />

      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" name="terms" required className="mt-0.5 size-4 accent-[var(--color-sea-900)]" />
        <span>
          I agree to the <Link href="/terms" className="font-semibold text-sea-900 underline">Terms</Link> and the{" "}
          <Link href="/privacy" className="font-semibold text-sea-900 underline">Privacy notice</Link>, and confirm my licence details are correct.
        </span>
      </label>
      <button className={button} disabled={pending}>{pending ? "Creating your account…" : "Create account"}</button>
      <p className="text-center text-sm text-ink-soft">
        Already have an account? <Link href="/agent/sign-in" className="font-semibold text-sea-900 hover:text-lagoon-700">Sign in</Link>
      </p>
    </form>
  );
}
