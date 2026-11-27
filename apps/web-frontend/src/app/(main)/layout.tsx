import type { Metadata } from "next";
import { AuthProvider } from "@/context/auth-provider";

export const metadata: Metadata = {
  title: "Workspace Account",
  robots: {
    index: false,
    follow: false,
  },
};

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AuthProvider>{children}</AuthProvider>;
}
