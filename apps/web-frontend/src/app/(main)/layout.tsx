import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import Asidebar from "@/features/account/components/Asidebar";
import Header from "@/features/account/components/Header";
import { AuthProvider } from "@/context/auth-provider";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthProvider>
      <SidebarProvider className="min-h-screen bg-white text-[#101828]">
        <Asidebar />
        <SidebarInset className="min-h-screen bg-white text-[#101828]">
          <main className="w-full min-h-screen bg-white text-[#101828]">
            <Header />
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </AuthProvider>
  );
}
