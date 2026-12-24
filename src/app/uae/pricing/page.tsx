import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing-page";

export const metadata: Metadata = {
  title: "Plans for brokers in the UAE",
  description: "List properties across all seven emirates on Go Search Property: start free, with 25 live listings during the launch offer, and choose a paid plan when you grow. Prices in US dollars.",
  alternates: { canonical: "/uae/pricing" },
};

export default function Page() {
  return <PricingPage country="AE" />;
}
