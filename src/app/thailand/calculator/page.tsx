import type { Metadata } from "next";
import { ThMortgageCalculator } from "@/components/thailand/mortgage-calculator";

export const metadata: Metadata = {
  title: "Thailand home loan calculator",
  description: "Estimate a Thai home loan, what foreigners can usually borrow, the monthly payment at banks' rates, and your share of the transfer and mortgage fees.",
  alternates: { canonical: "/thailand/calculator" },
};

export default function ThailandCalculatorPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold leading-tight text-sea-950 sm:text-[44px]">What will your home cost?</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-soft">
        Enter a price to see what a bank may lend you, the monthly payment and your share of the fees. For an exact quote, open a listing and request a sample computation from its agent.
      </p>
      <div className="mt-10">
        <ThMortgageCalculator price={5_000_000} editablePrice canRequest={false} />
      </div>
    </div>
  );
}
