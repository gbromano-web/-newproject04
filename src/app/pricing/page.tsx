import type { Metadata } from "next";
import { PricingPage } from "@/components/pricing-page";

export const metadata: Metadata = {
  title: "Plans for agents and brokers in the Philippines",
  description: "List properties on Go Search Property: start free, with 25 live listings during the launch offer, and choose a paid plan when you grow. Prices in US dollars.",
  alternates: { canonical: "/pricing" },
};

export default function Page() {
  return <PricingPage country="PH" />;
}
