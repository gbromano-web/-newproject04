import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing-page";

export const metadata: Metadata = {
  title: "Plans for property agents in Thailand",
  description: "List condos, houses and land in Bangkok, Phuket, Pattaya and across Thailand on Go Search Property: start free during the launch offer. Prices in US dollars.",
  alternates: { canonical: "/thailand/pricing" },
};

export default function Page() {
  return <PricingPage country="TH" />;
}
