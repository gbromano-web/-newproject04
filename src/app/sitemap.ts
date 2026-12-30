import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { SAMPLE_DATA } from "@/lib/ph/preview";
import { SA_FAL_LICENCE, UK_LIVE } from "@/lib/markets";
import { liveListingSlugs } from "@/lib/server/listings-repo";
import { log } from "@/lib/server/request";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://gosearchproperty.com").replace(/\/$/, "");
const UK = UK_LIVE ? ["/uk", "/uk/search", "/uk/calculator", "/uk/pricing"] : [];
const SAUDI = SA_FAL_LICENCE ? ["/saudi", "/saudi/search", "/saudi/calculator", "/saudi/pricing"] : [];
const PAGES = ["/", "/search", "/calculator", "/uae", "/uae/search", "/uae/calculator", "/pricing", "/uae/pricing", "/thailand", "/thailand/search", "/thailand/calculator", "/thailand/pricing", "/malaysia", "/malaysia/search", "/malaysia/calculator", "/malaysia/pricing", ...UK, ...SAUDI, "/about", "/contact", "/terms", "/privacy"];

/** Public pages plus every live listing. Sample listings are never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = PAGES.map((p) => ({ url: SITE + p, changeFrequency: ["/", "/search", "/uae", "/uae/search", "/saudi", "/saudi/search", "/thailand", "/thailand/search", "/malaysia", "/malaysia/search", "/uk", "/uk/search"].includes(p) ? "daily" : "monthly" }));
  if (SAMPLE_DATA) return pages;
  await connection(); // outside the try: the build stops here on purpose, which is not a failure
  try {
    const listings = await liveListingSlugs();
    return [...pages, ...listings.map((l) => ({ url: `${SITE}/property/${l.slug}`, lastModified: l.updatedAt, changeFrequency: "weekly" as const }))];
  } catch (e) {
    log("error", "sitemap.listings_failed", { error: e instanceof Error ? e.message : String(e) });
    return pages;
  }
}
