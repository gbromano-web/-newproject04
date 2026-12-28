import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PricingPage } from "@/components/pricing-page";
import { SA_FAL_LICENCE } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Plans for brokers in Saudi Arabia",
  description: "List properties in Riyadh, Jeddah and across the Kingdom on Go Search Property: for REGA FAL-licensed brokers, start free during the launch offer. Prices in US dollars.",
  alternates: { canonical: "/saudi/pricing" },
};

export default function Page() {
  if (!SA_FAL_LICENCE) redirect("/saudi");
  return <PricingPage country="SA" />;
}
