import { redirect } from "next/navigation";
import { UK_LIVE } from "@/lib/markets";
import type { Metadata } from "next";
import { UkMortgageCalculator } from "@/components/uk/mortgage-calculator";

export const metadata: Metadata = {
  title: "UK mortgage and stamp duty calculator",
  description: "Estimate a UK mortgage, the monthly repayment at average fixed rates, and the Stamp Duty, LBTT or Land Transaction Tax for England, Scotland, Wales and Northern Ireland.",
  alternates: { canonical: "/uk/calculator" },
};

export default function UkCalculatorPage() {
  if (!UK_LIVE) redirect("/uk"); // in progress: only the notice at /uk
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold leading-tight text-sea-950 sm:text-[44px]">What will your home cost?</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-soft">
        Enter a price to see the deposit, the monthly repayment and the tax on the purchase where the property is. For an exact quote, speak to a mortgage adviser; on a listing you can request a sample computation from its agent.
      </p>
      <div className="mt-10">
        <UkMortgageCalculator price={400_000} editablePrice canRequest={false} />
      </div>
    </div>
  );
}
