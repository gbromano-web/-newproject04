import type { MetadataRoute } from "next";
import { SAMPLE_DATA } from "@/lib/ph/preview";

/**
 * Real site: crawl everything except the API and the agent area.
 * AI training crawlers are turned away entirely: they copy listings and photos
 * into datasets and send no visitors. AI search and assistant fetchers (which
 * link back to the listing) follow the normal rules. robots.txt is a request,
 * not a lock: the Vercel Firewall's AI Bots rule enforces it (docs/PLAYBOOK.md 3.22).
 * The static preview replaces this with a no-crawl robots.txt (scripts/build-preview.sh).
 */
export const AI_TRAINING_CRAWLERS = [
  "GPTBot", "ClaudeBot", "anthropic-ai", "CCBot", "Google-Extended", "Applebot-Extended", "Bytespider",
  "meta-externalagent", "FacebookBot", "Amazonbot", "cohere-ai", "cohere-training-data-crawler", "Diffbot",
  "AI2Bot", "Ai2Bot-Dolma", "Timpibot", "ImagesiftBot", "omgili", "omgilibot", "PanguBot", "Kangaroo Bot", "img2dataset",
];

export default function robots(): MetadataRoute.Robots {
  // Sample listings must never be indexed under the brand's domain
  if (SAMPLE_DATA) return { rules: { userAgent: "*", disallow: "/" } };
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://gosearchproperty.com").replace(/\/$/, "");
  return {
    rules: [
      { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/admin", "/agent/", "/auth/", "/saved"] },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
