import type { Metadata } from "next";
import Link from "next/link";
import { CircuitLogoSvg } from "@/components/logo";
import { APP_ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Account Access",
  description: "Sign in or create your Sharedots distributed compute mesh account.",
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="w-full min-h-screen flex flex-col md:flex-row bg-[#fafbfc] text-gray-900">
      {/* Left Panel - Sharedots Visual Showcase (Seamless Edge-to-Edge Split) */}
      <div className="hidden md:flex md:w-1/2 lg:w-[46%] xl:w-[42%] sticky top-0 h-screen flex-col justify-between p-10 lg:p-14 shrink-0 overflow-hidden bg-black text-white">
        {/* Background Visual */}
        <div className="absolute inset-0 bg-[url('/auth-bg.png')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/60" />

        {/* Top Bar: Sharedots Logo and Back to Website */}
        <div className="relative z-10 flex justify-between items-center w-full">
          <Link
            href={APP_ROUTES.home}
            className="flex items-center gap-3 leading-none text-white hover:opacity-90 transition-opacity"
          >
            <CircuitLogoSvg size="32px" />
            <span className="font-bold text-xl leading-none tracking-wider text-white translate-y-[1px]">
              Sharedots
            </span>
          </Link>

          <Link
            href={APP_ROUTES.home}
            className="inline-flex items-center gap-1.5 text-white/90 hover:text-white text-xs font-semibold bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2 rounded-full backdrop-blur-md transition-all shadow-sm"
          >
            &larr; Back to website
          </Link>
        </div>

        {/* Center: Circuit Emblem & Network label */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto py-6">
          <div className="w-20 h-20 flex items-center justify-center rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xl shadow-2xl mb-4">
            <CircuitLogoSvg size="48px" />
          </div>
          <p className="text-white/80 text-xs tracking-widest uppercase font-medium">
            Universal Distributed Compute Network
          </p>
        </div>

        {/* Bottom Tagline */}
        <div className="relative z-10 w-full pb-2 text-center">
          <h2 className="text-white text-2xl lg:text-3xl font-semibold tracking-tight leading-snug">
            Pool Idle Compute Across Machines
          </h2>
          <p className="text-white/80 text-sm mt-2 max-w-sm mx-auto leading-relaxed">
            Orchestrate Python, WASM, and OCI workloads from one mesh—with 60fps P2P Remote-Dots access.
          </p>
          <div className="flex justify-center gap-2 mt-5">
            <div className="w-6 h-1 rounded-full bg-white/40" />
            <div className="w-6 h-1 rounded-full bg-white/40" />
            <div className="w-6 h-1 rounded-full bg-white" />
          </div>
        </div>
      </div>

      {/* Right Panel - Form Area (Clean Light Canvas) */}
      <div className="w-full md:w-1/2 lg:w-[54%] xl:w-[58%] flex flex-col items-center justify-center p-6 sm:p-12 lg:p-16 min-h-screen bg-[#fafbfc]">
        {/* Mobile Header */}
        <div className="w-full max-w-[440px] mb-8 md:hidden flex justify-between items-center">
          <Link href={APP_ROUTES.home} className="flex items-center gap-2 leading-none text-gray-900">
            <CircuitLogoSvg size="28px" />
            <span className="font-bold text-lg leading-none tracking-wider text-gray-900 translate-y-[1px]">
              Sharedots
            </span>
          </Link>
          <Link
            href={APP_ROUTES.home}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 transition-colors"
          >
            &larr; Back to website
          </Link>
        </div>

        {/* Form Container */}
        <div className="w-full max-w-[440px]">
          {children}
        </div>
      </div>
    </div>
  );
}

