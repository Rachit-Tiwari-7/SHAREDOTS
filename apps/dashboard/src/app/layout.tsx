import type { Metadata } from "next";
import "./globals.css";
import "./galaxy.css";

export const metadata: Metadata = {
  title: "Sharedots — Distributed Compute Control Plane",
  description: "Real-time cluster topology, worker telemetry, job execution, and benchmarks",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-navy-950 text-slate-200 antialiased">{children}</body>
    </html>
  );
}
