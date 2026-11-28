import type { MetadataRoute } from "next";
import { DOCS_SECTION_ENTRIES } from "@/features/help/docsSectionMeta";
import { APP_ROUTES } from "@/lib/routes";
import { getSiteUrl } from "@/lib/siteConfig";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const docsEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}${APP_ROUTES.dashboard}?nav=help`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}${APP_ROUTES.dashboard}?nav=workspace-guide`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    ...DOCS_SECTION_ENTRIES.map((entry) => ({
      url: `${siteUrl}${APP_ROUTES.dashboard}?nav=${entry.nav}&section=${encodeURIComponent(entry.id)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
  ];

  return [
    {
      url: `${siteUrl}${APP_ROUTES.home}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}${APP_ROUTES.howItWorks}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}${APP_ROUTES.animatedExplainer}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...docsEntries,
    {
      url: `${siteUrl}${APP_ROUTES.signup}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}${APP_ROUTES.login}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
