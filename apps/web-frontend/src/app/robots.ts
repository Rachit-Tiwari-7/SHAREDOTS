import type { MetadataRoute } from "next";
import { APP_ROUTES } from "@/lib/routes";
import { getSiteUrl } from "@/lib/siteConfig";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: APP_ROUTES.home,
        disallow: [
          APP_ROUTES.dashboard,
          APP_ROUTES.account,
          APP_ROUTES.sessions,
          "/api/",
          APP_ROUTES.confirmAccount,
          APP_ROUTES.forgotPassword,
          APP_ROUTES.resetPassword,
          APP_ROUTES.verifyMfa,
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
