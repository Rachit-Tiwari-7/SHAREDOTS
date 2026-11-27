import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RemoteDots AI — Animated Scroll Explainer",
  description:
    "Step-by-step interactive animated walkthrough of RemoteDots AI workstation execution, P2P WebRTC video tunneling, and mobile joystick control.",
  alternates: {
    canonical: "/animated-explainer",
  },
  openGraph: {
    title: "RemoteDots AI — Animated Explainer | Sharedots",
    description:
      "Scroll-driven visual explainer showing how RemoteDots AI bridges your mobile commander and desktop agent securely.",
    url: "/animated-explainer",
  },
};

export default function AnimatedExplainerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
