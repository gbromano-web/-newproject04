import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing-page";

export const metadata: Metadata = {
  title: "Plans for estate agents and negotiators in Malaysia",
  description: "List condos, terrace houses and new launches in Kuala Lumpur, Penang, Johor Bahru and across Malaysia on Go Search Property: start free during the launch offer. Prices in US dollars.",
  alternates: { canonical: "/malaysia/pricing" },
};

export default function Page() {
  return <PricingPage country="MY" />;
}
