import { SharedotsLandingPage } from "@/features/landing/SharedotsLandingPage";
import { SITE_META, getSiteUrl } from "@/lib/siteConfig";

export default function HomePage() {
  const siteUrl = getSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_META.name,
        url: siteUrl,
        logo: `${siteUrl}${SITE_META.iconPath}`,
        sameAs: [SITE_META.repoUrl],
      },
      {
        "@type": "WebSite",
        name: SITE_META.name,
        url: siteUrl,
        description: SITE_META.shortDescription,
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_META.name,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Windows, Linux, macOS, Android",
        license: "https://www.apache.org/licenses/LICENSE-2.0",
        url: siteUrl,
        screenshot: `${siteUrl}${SITE_META.ogImagePath}`,
        description: SITE_META.description,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SharedotsLandingPage />
    </>
  );
}
