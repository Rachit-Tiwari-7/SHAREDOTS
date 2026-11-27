import type { MetadataRoute } from "next";
import { SITE_META } from "@/lib/siteConfig";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_META.title,
    short_name: SITE_META.name,
    description: SITE_META.shortDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      {
        src: SITE_META.iconPath,
        sizes: "256x256",
        type: "image/png",
      },
      {
        src: SITE_META.faviconPath,
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
