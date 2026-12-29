import { redirect } from "next/navigation";
import { UK_LIVE } from "@/lib/markets";
import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing-page";

export const metadata: Metadata = {
  title: "Plans for estate and letting agents in the UK",
  description: "List flats and houses for sale and to rent in London, Manchester, Edinburgh and across the UK on Go Search Property: start free during the launch offer. Prices in US dollars.",
  alternates: { canonical: "/uk/pricing" },
};

export default function Page() {
  if (!UK_LIVE) redirect("/uk"); // in progress: only the notice at /uk
  return <PricingPage country="GB" />;
}
