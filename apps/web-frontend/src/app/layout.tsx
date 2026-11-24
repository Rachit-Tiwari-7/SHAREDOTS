import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  title: "SLAB | Self-Learning Agent Browser & Sharedots Control Plane",
  description:
    "SLAB is the AI browser infrastructure and distributed compute control plane powering autonomous agents across live websites.",
  icons: {
    icon: "/favicon.svg",
  },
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
