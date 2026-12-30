import type { CountryCode } from "@/lib/markets";

/**
 * Agent plans shown on /pricing (Philippines), /uae/pricing, /saudi/pricing, /thailand/pricing, /uk/pricing and /malaysia/pricing.
 * Change prices, limits or the launch offer here; the pricing pages read this file.
 *
 * Plans are priced and charged in US dollars, with a separate price list per
 * country (Philippine agents can't pay UAE prices, and UAE prices at Philippine
 * levels would undersell the market). Amounts are whole dollars before VAT.
 *
 * Benchmarks when set (November 2026):
 * - Philippines: Lamudi Pro about PHP 999 (about US$17) a month for 10 listings, with a free basic tier.
 * - UAE: no public rate cards; brokerages report AED 2,500-15,000+ (about US$680-4,100) per office
 *   per month on Property Finder or Bayut (subscription plus listing credits).
 * - Saudi Arabia (added December 2026): priced like the UAE, a Gulf market with similar portal costs.
 * - Malaysia (added December 2026): priced like Thailand. Change freely.
 * - United Kingdom (added December 2026): priced like the UAE; UK portals charge agents several
 *   hundred to over a thousand pounds a month. Change freely.
 * - Thailand (added December 2026): between the Philippines and the UAE; Thai portals charge agents
 *   from about THB 1,000 a month. Change freely.
 * Prices here sit below both, to win agents while the portal is new.
 *
 * Agents pay through Stripe (src/lib/server/billing.ts, /dashboard/billing). The live
 * listing limit is enforced when publishing; featured placement and extra agent seats
 * are still arranged by the team (Agency / Property."isFeatured"). During the launch
 * offer every verified agent gets Pro free. See docs/PLAYBOOK.md 3.18 and 3.19.
 */

export type PlanId = "starter" | "pro" | "broker";

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  /** US dollars per month, before VAT. 0 = free. */
  monthly: number;
  /** US dollars per year, before VAT (two months free). */
  yearly: number;
  listings: number;
  featuredPerMonth: number;
  seats: number;
  highlight?: boolean;
  cta: { label: string; href: string };
  includes: string[];
}

export const LAUNCH_OFFER = {
  /** Last day of the launch offer (inclusive). */
  until: "2027-03-31",
  label: "31 March 2027",
};

export const VAT = { PH: 12, AE: 5, SA: 15, TH: 7, GB: 20, MY: 8 } as const satisfies Record<CountryCode, number>;

/** Currency every plan is charged in (Stripe). */
export const PLAN_CURRENCY = { code: "usd", label: "US dollars (USD)" } as const;

export const PLANS: Record<CountryCode, Plan[]> = {
  PH: [
    {
      id: "starter",
      name: "Starter",
      tagline: "For a licensed agent trying the portal",
      monthly: 0,
      yearly: 0,
      listings: 3,
      featuredPerMonth: 0,
      seats: 1,
      cta: { label: "Create a free account", href: "/agent/sign-up" },
      includes: ["Verified PRC or DHSUD badge", "Viber, WhatsApp and inquiry leads", "Listing editor with up to 30 photos", "Lead dashboard"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "For full-time brokers and salespersons",
      monthly: 14,
      yearly: 140,
      listings: 25,
      featuredPerMonth: 2,
      seats: 1,
      highlight: true,
      cta: { label: "Start Pro free", href: "/agent/sign-up" },
      includes: ["Everything in Starter", "2 featured listings a month, shown first in search", "Email support"],
    },
    {
      id: "broker",
      name: "Brokerage",
      tagline: "For a broker with a team of salespersons",
      monthly: 44,
      yearly: 440,
      listings: 100,
      featuredPerMonth: 10,
      seats: 5,
      cta: { label: "Get Brokerage", href: "/dashboard/billing" },
      includes: ["Everything in Pro", "Up to 5 agents under one PRC broker", "10 featured listings a month", "Priority support"],
    },
  ],
  AE: [
    {
      id: "starter",
      name: "Starter",
      tagline: "For a registered broker trying the portal",
      monthly: 0,
      yearly: 0,
      listings: 3,
      featuredPerMonth: 0,
      seats: 1,
      cta: { label: "Create a free account", href: "/agent/sign-up" },
      includes: ["Verified broker registration (BRN) badge", "WhatsApp and inquiry leads", "Listing editor with up to 30 photos", "Lead dashboard"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "For full-time brokers",
      monthly: 79,
      yearly: 790,
      listings: 25,
      featuredPerMonth: 2,
      seats: 1,
      highlight: true,
      cta: { label: "Start Pro free", href: "/agent/sign-up" },
      includes: ["Everything in Starter", "2 featured listings a month, shown first in search", "Email support"],
    },
    {
      id: "broker",
      name: "Brokerage",
      tagline: "For an office with several brokers",
      monthly: 269,
      yearly: 2690,
      listings: 100,
      featuredPerMonth: 10,
      seats: 5,
      cta: { label: "Get Brokerage", href: "/dashboard/billing" },
      includes: ["Everything in Pro", "Up to 5 brokers under one office (ORN)", "10 featured listings a month", "Priority support"],
    },
  ],
  SA: [
    {
      id: "starter",
      name: "Starter",
      tagline: "For a FAL-licensed broker trying the portal",
      monthly: 0,
      yearly: 0,
      listings: 3,
      featuredPerMonth: 0,
      seats: 1,
      cta: { label: "Create a free account", href: "/agent/sign-up" },
      includes: ["Verified REGA FAL licence badge", "WhatsApp and inquiry leads", "Listing editor with up to 30 photos", "Lead dashboard"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "For full-time brokers",
      monthly: 79,
      yearly: 790,
      listings: 25,
      featuredPerMonth: 2,
      seats: 1,
      highlight: true,
      cta: { label: "Start Pro free", href: "/agent/sign-up" },
      includes: ["Everything in Starter", "2 featured listings a month, shown first in search", "Email support"],
    },
    {
      id: "broker",
      name: "Brokerage",
      tagline: "For an office with several brokers",
      monthly: 269,
      yearly: 2690,
      listings: 100,
      featuredPerMonth: 10,
      seats: 5,
      cta: { label: "Get Brokerage", href: "/dashboard/billing" },
      includes: ["Everything in Pro", "Up to 5 brokers under one FAL-licensed office", "10 featured listings a month", "Priority support"],
    },
  ],
  TH: [
    {
      id: "starter",
      name: "Starter",
      tagline: "For a registered agent trying the portal",
      monthly: 0,
      yearly: 0,
      listings: 3,
      featuredPerMonth: 0,
      seats: 1,
      cta: { label: "Create a free account", href: "/agent/sign-up" },
      includes: ["Verified agent badge", "WhatsApp and inquiry leads", "Listing editor with up to 30 photos", "Lead dashboard"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "For full-time brokers and salespersons",
      monthly: 29,
      yearly: 290,
      listings: 25,
      featuredPerMonth: 2,
      seats: 1,
      highlight: true,
      cta: { label: "Start Pro free", href: "/agent/sign-up" },
      includes: ["Everything in Starter", "2 featured listings a month, shown first in search", "Email support"],
    },
    {
      id: "broker",
      name: "Brokerage",
      tagline: "For a broker with a team of salespersons",
      monthly: 89,
      yearly: 890,
      listings: 100,
      featuredPerMonth: 10,
      seats: 5,
      cta: { label: "Get Brokerage", href: "/dashboard/billing" },
      includes: ["Everything in Pro", "Up to 5 agents under one agency", "10 featured listings a month", "Priority support"],
    },
  ],
  MY: [
    {
      id: "starter",
      name: "Starter",
      tagline: "For a registered agent trying the portal",
      monthly: 0,
      yearly: 0,
      listings: 3,
      featuredPerMonth: 0,
      seats: 1,
      cta: { label: "Create a free account", href: "/agent/sign-up" },
      includes: ["Verified REN or REA badge", "WhatsApp and inquiry leads", "Listing editor with up to 30 photos", "Lead dashboard"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "For full-time negotiators (REN) and agents",
      monthly: 29,
      yearly: 290,
      listings: 25,
      featuredPerMonth: 2,
      seats: 1,
      highlight: true,
      cta: { label: "Start Pro free", href: "/agent/sign-up" },
      includes: ["Everything in Starter", "2 featured listings a month, shown first in search", "Email support"],
    },
    {
      id: "broker",
      name: "Brokerage",
      tagline: "For an agency firm with a team of negotiators",
      monthly: 89,
      yearly: 890,
      listings: 100,
      featuredPerMonth: 10,
      seats: 5,
      cta: { label: "Get Brokerage", href: "/dashboard/billing" },
      includes: ["Everything in Pro", "Up to 5 negotiators under one firm", "10 featured listings a month", "Priority support"],
    },
  ],
  GB: [
    {
      id: "starter",
      name: "Starter",
      tagline: "For a registered agent trying the portal",
      monthly: 0,
      yearly: 0,
      listings: 3,
      featuredPerMonth: 0,
      seats: 1,
      cta: { label: "Create a free account", href: "/agent/sign-up" },
      includes: ["Verified redress scheme badge", "WhatsApp and inquiry leads", "Listing editor with up to 30 photos", "Lead dashboard"],
    },
    {
      id: "pro",
      name: "Pro",
      tagline: "For full-time brokers",
      monthly: 79,
      yearly: 790,
      listings: 25,
      featuredPerMonth: 2,
      seats: 1,
      highlight: true,
      cta: { label: "Start Pro free", href: "/agent/sign-up" },
      includes: ["Everything in Starter", "2 featured listings a month, shown first in search", "Email support"],
    },
    {
      id: "broker",
      name: "Brokerage",
      tagline: "For an office with several brokers",
      monthly: 269,
      yearly: 2690,
      listings: 100,
      featuredPerMonth: 10,
      seats: 5,
      cta: { label: "Get Brokerage", href: "/dashboard/billing" },
      includes: ["Everything in Pro", "Up to 5 agents under one agency", "10 featured listings a month", "Priority support"],
    },
  ],
};

/** "$44" or "$2,690" (US dollars); 0 is "Free". The country is kept for callers; every plan is in USD. */
export function planPrice(amount: number, _country?: CountryCode): string {
  if (amount === 0) return "Free";
  return `$${amount.toLocaleString("en-US")}`;
}

// ─── One price list with the CRM ─────────────────────────────────────────────

/**
 * The shared plans of this site and the CRM, per person a month, shown when
 * ONE_PRICE_LIST=1 (docs/PLAYBOOK.md 3.25). They are paid in the CRM, whose Stripe
 * prices decide what is charged: change both together. Listing limits: the CRM's
 * src/server/entitlements.ts.
 */
export interface SharedPlan {
  id: "pro" | "business";
  name: string;
  tagline: string;
  price: Record<CountryCode, number>;
  /** Live listings on this site, per person. */
  listings: number;
  highlight?: boolean;
  cta: { label: string; href: string };
  includes: string[];
}

/** Everyone starts with this, without a card: everything in Business. The CRM decides it, in the same file. */
export const TRIAL = { days: 7, people: 3, listings: 25 };

export const SHARED_PLANS: SharedPlan[] = [
  {
    id: "pro",
    name: "Pro",
    tagline: "For agents and teams who sell every week",
    price: { PH: 19, AE: 59, SA: 59, TH: 29, GB: 59, MY: 29 },
    listings: 25,
    highlight: true,
    cta: { label: `Try free for ${TRIAL.days} days`, href: "/agent/sign-up" },
    includes: ["Verified licence badge", "Inquiries straight to your CRM", "Unlimited contacts and lead forms", "Email, WhatsApp and SMS from the CRM", "Follow-up sequences and 10 automations", "Connect your own website too"],
  },
  {
    id: "business",
    name: "Business",
    tagline: "For brokerages that need control",
    price: { PH: 35, AE: 99, SA: 99, TH: 49, GB: 99, MY: 49 },
    listings: 50,
    cta: { label: `Try free for ${TRIAL.days} days`, href: "/agent/sign-up" },
    includes: ["Everything in Pro", "Unlimited automations", "Audit log of every change"],
  },
];
