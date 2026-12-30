import { MarketSearch, searchMetadata } from "@/components/ph/market-search";

export const generateMetadata = (props: PageProps<"/malaysia/search">) => searchMetadata(props.searchParams, "MY");

export default function MalaysiaSearchPage(props: PageProps<"/malaysia/search">) {
  return <MarketSearch searchParams={props.searchParams} country="MY" />;
}
