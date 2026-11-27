import { Suspense } from "react";
import "../../galaxy.css";
import { DashboardShell } from "@/features/dashboard";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#ECEEF2] text-xs font-mono text-[#64748B]">
          Loading Sharedots Account...
        </div>
      }
    >
      <DashboardShell initialNav="account" />
    </Suspense>
  );
}
