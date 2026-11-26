import type { Metadata } from "next";
import "../galaxy.css";
import { DashboardShell } from "@/dashboard";
import { AuthProvider } from "@/context/auth-provider";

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
      <DashboardShell />
    </AuthProvider>
  );
}
