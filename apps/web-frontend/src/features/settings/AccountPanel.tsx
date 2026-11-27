"use client";

import EnableMfa from "@/features/account/components/EnableMfa";
import Sessions from "@/features/account/components/Sessions";
import UnverifiedEmailBanner from "@/features/account/components/UnverifiedEmailBanner";
import { CircuitLogoSvg } from "@/components/logo";
import { useAuthContext } from "@/context/auth-provider";

interface AccountPanelProps {
  section?: "security" | "sessions";
}

/** Clean full-bleed Account Security & Sessions view using the Sharedots emblem. */
export function AccountPanel({ section = "security" }: AccountPanelProps) {
  const { user } = useAuthContext();
  const isSessionsView = section === "sessions";

  return (
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#EAECF0]">
        <div className="flex items-center gap-3.5 min-w-0">
          <CircuitLogoSvg size="36px" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-base font-extrabold text-[#101828] tracking-tight">
                {isSessionsView ? "Sessions" : "Security & 2FA"}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  user?.userPreferences?.enable2FA
                    ? "bg-[#B9F046]/25 text-[#153026]"
                    : "bg-[#F2F4F7] text-[#475467]"
                }`}
              >
                {user?.userPreferences?.enable2FA ? "2FA Enabled" : "2FA Optional"}
              </span>
            </div>
            <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
              {user
                ? `${user.name} · ${user.email}`
                : "Manage your Sharedots authenticator, recovery codes, and active devices."}
            </p>
          </div>
        </div>
      </div>

      <div className="pt-5">
        <UnverifiedEmailBanner />
        {isSessionsView ? <Sessions /> : <EnableMfa />}
      </div>
    </div>
  );
}
