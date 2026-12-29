import { redirect } from "next/navigation";
import { UK_LIVE } from "@/lib/markets";
import { MarketSearch, searchMetadata } from "@/components/ph/market-search";

export const generateMetadata = (props: PageProps<"/uk/search">) => searchMetadata(props.searchParams, "GB");

export default function UkSearchPage(props: PageProps<"/uk/search">) {
  if (!UK_LIVE) redirect("/uk"); // in progress: only the notice at /uk
  return <MarketSearch searchParams={props.searchParams} country="GB" />;
}
