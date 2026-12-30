import type { Metadata } from "next";
import { MyMortgageCalculator } from "@/components/malaysia/mortgage-calculator";

export const metadata: Metadata = {
  title: "Malaysia home loan and stamp duty calculator",
  description: "Estimate a Malaysian home loan, the monthly instalment at typical rates, and the stamp duty on the transfer and the loan, for Malaysians and foreign buyers.",
  alternates: { canonical: "/malaysia/calculator" },
};

export default function MalaysiaCalculatorPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold leading-tight text-sea-950 sm:text-[44px]">What will your home cost?</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-soft">
        Enter a price to see the down payment, the monthly instalment and the stamp duty. Banks decide the final margin and rate; on a listing you can request a sample computation from its agent.
      </p>
      <div className="mt-10">
        <MyMortgageCalculator price={700_000} editablePrice canRequest={false} />
      </div>
    </div>
  );
}
