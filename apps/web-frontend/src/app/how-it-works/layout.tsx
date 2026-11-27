import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RemoteDots AI — How It Works",
  description:
    "Explore RemoteDots AI desktop and mobile remote control over encrypted peer-to-peer WebRTC, 33 autonomous workstation tools, CLI subscription proxy, and Away Mode security.",
  alternates: {
    canonical: "/how-it-works",
  },
  openGraph: {
    title: "RemoteDots AI — How It Works | Sharedots",
    description:
      "Voice and text workstation control from your phone over encrypted WebRTC, CLI subscription proxy, OmniParser vision, and DualToolEvaluator safety.",
    url: "/how-it-works",
  },
};

export default function HowItWorksLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
