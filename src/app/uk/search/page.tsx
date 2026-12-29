import { MarketSearch, searchMetadata } from "@/components/ph/market-search";

export const generateMetadata = (props: PageProps<"/uk/search">) => searchMetadata(props.searchParams, "GB");

export default function UkSearchPage(props: PageProps<"/uk/search">) {
  return <MarketSearch searchParams={props.searchParams} country="GB" />;
}
