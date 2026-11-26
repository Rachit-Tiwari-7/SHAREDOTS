import "../galaxy.css";
import { DashboardShell } from "@/dashboard";
import { AuthProvider } from "@/context/auth-provider";

export default function DashboardPage() {
  return (
    <AuthProvider>
      <DashboardShell />
    </AuthProvider>
  );
}
