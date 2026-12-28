import { redirect } from "next/navigation";
import { MarketSearch, searchMetadata } from "@/components/ph/market-search";
import { SA_FAL_LICENCE } from "@/lib/markets";

export const generateMetadata = (props: PageProps<"/saudi/search">) => searchMetadata(props.searchParams, "SA");

export default function SaudiSearchPage(props: PageProps<"/saudi/search">) {
  if (!SA_FAL_LICENCE) redirect("/saudi"); // switched on with the portal's FAL licence (src/lib/markets.ts)
  return <MarketSearch searchParams={props.searchParams} country="SA" />;
}
