"use server";

import { createHash } from "node:crypto";
import { myLicence } from "@/lib/malaysia/licence";
import { ukLicence } from "@/lib/uk/licence";
import { BOT_BLOCKED, blockedAsBot } from "@/lib/server/bot-check";
import { headers } from "next/headers";
import { after } from "next/server";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { isLive } from "@/lib/markets";
import { thaiLicence } from "@/lib/thailand/licence";
import { regulatorFor } from "@/lib/uae/regulators";
import { supabaseServer } from "@/lib/server/agent-session";
import { db } from "@/lib/server/db";
import { passwordProblem } from "@/lib/server/password-policy";
import { checkFormToken } from "@/lib/server/form-token";
import { ipHash, log, rateLimit } from "@/lib/server/request";
import { applicationAlert } from "@/lib/server/notices";
import type { AgentApplication } from "@/lib/server/agent-session";

/** Values echoed back on an error so the form stays filled (never the password). */
export type SignUpValues = Partial<Record<"fullName" | "email" | "country" | "licenseType" | "prc" | "dhsud" | "supervisor" | "emirate" | "brn" | "orn" | "fal" | "dbd" | "assoc" | "redress" | "redressNo" | "larn" | "myAgentNo" | "myFirmNo" | "brokerage", string>>;
export type SignUpState = { error?: string; field?: string; ok?: string; values?: SignUpValues };

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const E164 = /^\+[1-9]\d{7,14}$/;
const PRC = /^\d{5,7}$/; // PRC real estate broker licence numbers
const DHSUD = /^[A-Za-z0-9][A-Za-z0-9 -]{3,29}$/;
const UAE_NUMBER = /^\d{3,10}$/;
const FAL = /^\d{7,12}$/; // REGA FAL brokerage licence numbers
const DBD = /^\d{13}$/; // Thai juristic person (company) registration number
const ASSOC = /^[A-Za-z0-9][A-Za-z0-9 .\/-]{2,39}$/; // e.g. "TREBA 1234"
const REDRESS_NO = /^[A-Za-z0-9][A-Za-z0-9\/-]{2,19}$/; // TPO or Property Redress membership number
const LARN = /^LARN\d{7}$/i; // Scottish Letting Agent Register number
const MY_AGENT_NO = /^(REN|REA|PEA|E) ?\d{3,6}$/; // BOVAEA: REN 12345 (negotiator), E 1234 (registered estate agent), PEA 1234
const MY_FIRM_NO = /^[A-Z0-9][A-Z0-9 ().\/-]{2,19}$/; // firm registration, e.g. E (1) 1234
const NAME = /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,99}$/u;
const TERMS_VERSION = "2026-12-30"; // Malaysia added
const HOUR = 60 * 60_000;
const MAX_FORM_AGE_MS = 2 * HOUR;
const minSeconds = () => Number(process.env.SIGNUP_MIN_SECONDS ?? 3);

const text = (f: FormData, k: string, max = 120) => String(f.get(k) ?? "").trim().slice(0, max);

const sent = (email: string) =>
  `Check your inbox at ${email} and open the link to confirm your email address (it works once). We then check your licence and email you when your agent account is active.`;

/**
 * Agent sign-up. Creates a Supabase account that cannot be used until the
 * email is confirmed, with the licence details stored on it as an application.
 * The account sees no data until an admin checks the licence and links an
 * agent profile (see docs/PLAYBOOK.md, "Approve an agent").
 */
export async function signUp(_: SignUpState, form: FormData): Promise<SignUpState> {
  if (SAMPLE_DATA) return { error: "Agent sign-up opens when real listings go live." };

  const values: SignUpValues = {
    fullName: text(form, "fullName", 100),
    email: text(form, "email", 254).toLowerCase(),
    country: text(form, "country", 2),
    licenseType: text(form, "licenseType", 40),
    prc: text(form, "prc", 20),
    dhsud: text(form, "dhsud", 30),
    supervisor: text(form, "supervisor", 20),
    emirate: text(form, "emirate", 40),
    brn: text(form, "brn", 20),
    orn: text(form, "orn", 20),
    fal: text(form, "fal", 20).replace(/\s+/g, ""),
    dbd: text(form, "dbd", 20).replace(/[\s-]+/g, ""),
    assoc: text(form, "assoc", 40),
    redress: text(form, "redress", 3),
    redressNo: text(form, "redressNo", 20).replace(/\s+/g, "").toUpperCase(),
    larn: text(form, "larn", 20).replace(/\s+/g, "").toUpperCase(),
    myAgentNo: text(form, "myAgentNo", 12).replace(/\s+/g, " ").toUpperCase().replace(/^(REN|REA|PEA|E) ?(\d)/, "$1 $2"),
    myFirmNo: text(form, "myFirmNo", 20).replace(/\s+/g, " ").toUpperCase(),
    brokerage: text(form, "brokerage", 120),
  };
  const fail = (error: string, field?: string): SignUpState => ({ error, field, values });
  const email = values.email!;
  const ip = ipHash({ headers: await headers() });

  // Bots: a field people never see, and a form submitted faster than a person can fill it
  if (text(form, "website", 200)) {
    log("info", "signup.honeypot", { ipHash: ip });
    return { ok: sent(email) }; // look successful so the bot learns nothing
  }
  if (await blockedAsBot("signup")) return { error: BOT_BLOCKED, values };
  const token = checkFormToken("signup", String(form.get("t") ?? ""), minSeconds() * 1000, MAX_FORM_AGE_MS);
  if (token === "fast") return fail("That was quick. Please check your details and press Create account again.");
  if (token === "expired" || token === "invalid") return fail("This form has expired. Reload the page and try again.");

  // Details
  if (!NAME.test(values.fullName!)) return fail("Enter your full name as it appears on your licence.", "fullName");
  if (!EMAIL.test(email)) return fail("Enter a valid email address.", "email");
  const mobile = String(form.get("mobile") ?? "").trim();
  if (!E164.test(mobile)) return fail("Enter your mobile number with its country code.", "mobile");
  if (!isLive(values.country)) return fail("Choose the country where you work.", "country");

  let licence: Partial<AgentApplication>;
  if (values.country === "PH") {
    if (values.licenseType === "REAL_ESTATE_BROKER") {
      if (!PRC.test(values.prc!)) return fail("Enter your PRC licence number (5 to 7 digits).", "prc");
      licence = { licenseType: "REAL_ESTATE_BROKER", prcLicenseNumber: values.prc };
    } else if (values.licenseType === "REAL_ESTATE_SALESPERSON") {
      if (!DHSUD.test(values.dhsud!)) return fail("Enter your DHSUD accreditation number.", "dhsud");
      if (!PRC.test(values.supervisor!)) return fail("Enter your supervising broker's PRC licence number.", "supervisor");
      licence = { licenseType: "REAL_ESTATE_SALESPERSON", dhsudAccreditationNumber: values.dhsud, supervisingBrokerPrc: values.supervisor };
    } else {
      return fail("Choose broker or salesperson.", "licenseType");
    }
  } else if (values.country === "GB") {
    // UK agents have no licence: they must belong to an approved redress scheme
    // (Scottish letting agents may give their Letting Agent Register number instead)
    const scheme = values.redress === "TPO" || values.redress === "PRS" ? values.redress : "";
    if (!values.redressNo && !values.larn) return fail("Enter your redress scheme membership number.", "redressNo");
    if (values.redressNo && !scheme) return fail("Choose your redress scheme.", "redress");
    if (values.redressNo && !REDRESS_NO.test(values.redressNo)) return fail("Enter the membership number as it appears on your scheme certificate.", "redressNo");
    if (values.larn && !LARN.test(values.larn)) return fail("A Scottish Letting Agent Register number looks like LARN1234567.", "larn");
    licence = { licenseType: "UK_AGENT", ukRedressScheme: values.redressNo && scheme ? scheme : undefined, ukRedressNumber: values.redressNo || undefined, ukLettingAgentNumber: values.larn || undefined };
  } else if (values.country === "MY") {
    // Malaysia: every advert must show the agent's BOVAEA number and the firm's registration number
    if (!values.myAgentNo) return fail("Enter your BOVAEA registration number (REN, REA or PEA).", "myAgentNo");
    if (!MY_AGENT_NO.test(values.myAgentNo)) return fail("Enter your number as it appears on your BOVAEA tag, for example REN 12345 or E 1234.", "myAgentNo");
    if (!values.myFirmNo) return fail("Enter your firm's BOVAEA registration number.", "myFirmNo");
    if (!MY_FIRM_NO.test(values.myFirmNo)) return fail("Enter the firm's registration number as BOVAEA shows it, for example E (1) 1234.", "myFirmNo");
    licence = { licenseType: "MY_AGENT", myAgentNumber: values.myAgentNo, myFirmNumber: values.myFirmNo };
  } else if (values.country === "TH") {
    // Thailand has no agent licence: an agent shows a registered company or association membership
    if (!values.dbd && !values.assoc) return fail("Enter your company registration number or your real estate association membership.", "dbd");
    if (values.dbd && !DBD.test(values.dbd)) return fail("The company registration number has 13 digits.", "dbd");
    if (values.assoc && !ASSOC.test(values.assoc)) return fail("Enter the association and your member number, e.g. TREBA 1234.", "assoc");
    licence = { licenseType: "TH_AGENT", thaiCompanyNumber: values.dbd || undefined, thaiAssociationNumber: values.assoc || undefined };
  } else if (values.country === "SA") {
    if (!FAL.test(values.fal!)) return fail("Enter your REGA FAL licence number (digits only).", "fal");
    licence = { licenseType: "SA_BROKER", falLicenseNumber: values.fal };
  } else {
    const reg = regulatorFor(values.emirate!);
    if (!reg) return fail("Choose the emirate where you are registered.", "emirate");
    if (!UAE_NUMBER.test(values.brn!)) return fail("Enter your broker registration number (digits only).", "brn");
    if (!UAE_NUMBER.test(values.orn!)) return fail("Enter your brokerage's office registration number (digits only).", "orn");
    licence = { licenseType: "UAE_BROKER", emirate: values.emirate, uaeRegulator: reg.regulator, uaeBrokerNumber: values.brn, uaeOfficeNumber: values.orn };
  }
  if (values.brokerage && values.brokerage.length < 2) return fail("Enter your brokerage's name, or leave it blank.", "brokerage");

  const password = String(form.get("password") ?? "").slice(0, 201);
  if (password !== String(form.get("confirm") ?? "").slice(0, 201)) return fail("The two passwords do not match.", "password");
  if (form.get("terms") !== "on") return fail("Agree to the Terms and Privacy notice to create an account.", "terms");

  const weak = await passwordProblem(password, { email, name: values.fullName });
  if (weak) return fail(weak, "password");

  // Only attempts that reach Supabase count, so fixing a typo or choosing another password never locks anyone out
  const byVisitor = await rateLimit(`signup:ip:${ip}`, 5, HOUR);
  const byEmail = await rateLimit(`signup:email:${createHash("sha256").update(email).digest("hex").slice(0, 24)}`, 3, HOUR);
  if (!byVisitor.ok || !byEmail.ok) {
    log("warn", "signup.rate_limited", { ipHash: ip, scope: byVisitor.ok ? "email" : "visitor" });
    return fail("Too many sign-ups from here. Please try again in an hour.");
  }

  const sb = await supabaseServer();
  if (!sb) return fail("Sign-up is temporarily unavailable. Please try again in a few minutes.");
  const application: AgentApplication = {
    country: values.country,
    fullName: values.fullName!,
    mobile,
    brokerage: values.brokerage || undefined,
    ...licence,
    consentedAt: new Date().toISOString(),
    termsVersion: TERMS_VERSION,
  } as AgentApplication;
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${site}/auth/confirm?next=/dashboard`, data: { full_name: values.fullName, name: values.fullName, application } },
  });
  if (error) {
    if (error.name === "AuthRetryableFetchError" || !error.status || error.status >= 500) {
      log("error", "signup.unavailable", { ipHash: ip, status: error.status ?? null });
      return fail("Sign-up is temporarily unavailable. Please try again in a few minutes.");
    }
    if (error.status === 429) return fail("Too many sign-ups right now. Please try again in an hour.");
    if (error.code === "weak_password") return fail(error.message, "password");
    if (error.code === "signup_disabled") return fail("Sign-up is closed at the moment. Please contact us.");
    log("warn", "signup.failed", { ipHash: ip, code: error.code ?? null });
    return fail("Your account could not be created. Please check your details and try again.");
  }
  // Supabase hides whether the email was already registered (an existing account comes back with no
  // identities and no email is sent); the visitor sees the same message either way
  const created = !!data.user && (data.user.identities?.length ?? 0) > 0;
  if (created) {
    await db()
      ?.query(
        `INSERT INTO "AuditLog" (id, action, "entityType", "entityId", after, "ipHash", "createdAt")
         VALUES (gen_random_uuid()::text, 'agent.applied', 'User', $1, $2, $3, now())`,
        [data.user!.id, { country: application.country, licenseType: application.licenseType }, ip],
      )
      .catch((e) => log("warn", "signup.audit_failed", { error: e instanceof Error ? e.message : String(e) }));
    const a = application;
    const licence =
      a.licenseType === "MY_AGENT"
        ? myLicence(a.myAgentNumber, a.myFirmNumber)
        : a.licenseType === "UK_AGENT"
        ? ukLicence(a.ukRedressScheme, a.ukRedressNumber, a.ukLettingAgentNumber)
        : a.licenseType === "TH_AGENT"
        ? thaiLicence(a.thaiCompanyNumber, a.thaiAssociationNumber)
        : a.licenseType === "SA_BROKER"
        ? `REGA FAL ${a.falLicenseNumber}`
        : a.licenseType === "UAE_BROKER"
        ? `${a.uaeRegulator} ${a.uaeBrokerNumber} (${a.emirate})`
        : a.licenseType === "REAL_ESTATE_BROKER"
          ? `PRC ${a.prcLicenseNumber}`
          : `DHSUD ${a.dhsudAccreditationNumber}, under PRC broker ${a.supervisingBrokerPrc}`;
    after(() => applicationAlert({ name: a.fullName, country: a.country, licence }).catch(() => {}));
  }
  log("info", "signup.submitted", { ipHash: ip, created, country: application.country });
  return { ok: sent(email) };
}
