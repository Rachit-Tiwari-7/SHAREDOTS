"use client";

import React from "react";
import QueryProvider from "@/context/query-provider";
import { Toaster } from "@/components/ui/toaster";
import { CookieConsentPopup } from "@/components/CookieConsentPopup";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      {children}
      <Toaster />
      <CookieConsentPopup />
    </QueryProvider>
  );
}
