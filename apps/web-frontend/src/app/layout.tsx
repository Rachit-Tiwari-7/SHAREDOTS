import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers";
import { SITE_META, getSiteUrl } from "@/lib/siteConfig";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-dm-sans",
});

const siteUrl = getSiteUrl();
const googleSiteVerification = (
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  process.env.GOOGLE_SITE_VERIFICATION ||
  ""
).trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_META.title,
    template: `%s | ${SITE_META.name}`,
  },
  description: SITE_META.description,
  applicationName: SITE_META.name,
  referrer: "origin-when-cross-origin",
  keywords: [
    "Sharedots",
    "distributed compute",
    "compute mesh",
    "P2P compute network",
    "Python @client.remote",
    "WASM workers",
    "OCI containers",
    "WebGPU compute",
    "Remote-Dots",
    "60fps remote desktop",
    "Rust compute daemon",
  ],
  authors: [
    {
      name: "Sharedots Contributors",
      url: SITE_META.repoUrl,
    },
  ],
  creator: SITE_META.name,
  publisher: SITE_META.name,
  category: "Technology",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE_META.name,
    title: SITE_META.ogTitle,
    description: SITE_META.description,
    images: [
      {
        url: SITE_META.ogImagePath,
        width: 1200,
        height: 630,
        alt: "Sharedots — Universal Distributed Compute Network & Remote-Dots Control Plane",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_META.ogTitle,
    description: SITE_META.shortDescription,
    images: [SITE_META.ogImagePath],
  },
  icons: {
    icon: [
      { url: SITE_META.faviconPath, type: "image/svg+xml" },
      { url: SITE_META.iconPath, type: "image/png", sizes: "256x256" },
    ],
    apple: [{ url: SITE_META.iconPath, type: "image/png", sizes: "256x256" }],
    shortcut: SITE_META.faviconPath,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(googleSiteVerification
    ? { verification: { google: googleSiteVerification } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`js js-reveal ${dmSans.className} ${dmSans.variable}`}
      data-nav-mode="code"
      data-nav-variant="enhanced"
      style={{
        ["--mega-flat-col-width" as string]: "320px",
        ["--mega-spotlight-width" as string]: "300px",
      }}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link
          rel="preload"
          href="/assets/SuisseIntl-Regular-DatKnXsG.woff2"
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
        <link
          rel="preload"
          href="/assets/SuisseIntl-Medium-SPhcwT-k.woff2"
          as="font"
          type="font/woff2"
          crossOrigin=""
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
