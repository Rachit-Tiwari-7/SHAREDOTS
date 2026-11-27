import type { Metadata } from "next";
import { Suspense } from "react";
import "../galaxy.css";
import { AuthProvider } from "@/context/auth-provider";
import { DashboardShell } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Control Plane Dashboard",
  description:
    "Monitor distributed compute mesh rooms, GPU/RAM/Wi-Fi telemetry, live node logs, and Remote-Dots connections.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardPage() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-[#ECEEF2] text-xs font-mono text-[#64748B]">
            Loading Sharedots Control Plane...
          </div>
        }
      >
        <DashboardShell />
      </Suspense>
    </AuthProvider>
  );
}
