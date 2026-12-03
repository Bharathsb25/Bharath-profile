import type { MetadataRoute } from "next";
import { samples } from "@/data/samples";

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

// Every public page, for search engines and cookie scanners (which crawl the
// sitemap to find pages that set cookies). /admin and /api stay out.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/lifecycle", priority: 0.8 },
    { path: "/certificates", priority: 0.7 },
    { path: "/services", priority: 0.8 },
    { path: "/freelance", priority: 0.8 },
    { path: "/samples", priority: 0.6 },
    ...samples.map((s) => ({ path: `/samples/${s.slug}`, priority: 0.5 })),
    { path: "/privacy", priority: 0.3 },
  ];
  return pages.map(({ path, priority }) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency: "monthly",
    priority,
  }));
}
