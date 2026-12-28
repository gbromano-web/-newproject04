import { MarketSearch, searchMetadata } from "@/components/ph/market-search";

export const generateMetadata = (props: PageProps<"/thailand/search">) => searchMetadata(props.searchParams, "TH");

export default function ThailandSearchPage(props: PageProps<"/thailand/search">) {
  return <MarketSearch searchParams={props.searchParams} country="TH" />;
}
