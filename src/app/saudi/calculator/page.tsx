import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SaMortgageCalculator } from "@/components/saudi/mortgage-calculator";
import { SA_FAL_LICENCE } from "@/lib/markets";

export const metadata: Metadata = {
  title: "Saudi home finance calculator",
  description: "Estimate your financing limit under SAMA rules, a monthly payment at banks' advertised rates, and the purchase charges: real estate transaction tax, the non-Saudi fee and brokerage.",
  alternates: { canonical: "/saudi/calculator" },
};

export default function SaudiCalculatorPage() {
  if (!SA_FAL_LICENCE) redirect("/saudi");
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold leading-tight text-sea-950 sm:text-[44px]">What will your home cost?</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-soft">
        Enter a price to see how much a bank may finance, the monthly payment and the charges on a purchase. For an exact quote, open a listing and request a sample computation from its broker.
      </p>
      <div className="mt-10">
        <SaMortgageCalculator price={2_000_000} city="Riyadh" editablePrice canRequest={false} />
      </div>
    </div>
  );
}
