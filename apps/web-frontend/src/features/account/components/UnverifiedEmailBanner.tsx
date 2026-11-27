"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MailWarning, CheckCircle2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useAuthContext } from "@/context/auth-provider";
import { resendVerificationMutationFn } from "@/lib/api";
import { APP_ROUTES } from "@/lib/routes";
import { toast } from "@/hooks/use-toast";

export default function UnverifiedEmailBanner() {
  const { user, isLoading } = useAuthContext();
  const [sent, setSent] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: resendVerificationMutationFn,
  });

  if (isLoading || !user || user.isEmailVerified) return null;

  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
        <div className="flex items-center gap-2.5">
          <MailWarning className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            Your email <strong>{user.email}</strong> is not verified yet.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isPending || sent}
            onClick={() =>
              mutate(
                { email: user.email },
                {
                  onSuccess: () => {
                    setSent(true);
                    toast({
                      title: "Verification email sent",
                      description: `Sent a fresh link & code to ${user.email}.`,
                    });
                  },
                  onError: (err) =>
                    toast({
                      title: "Could not resend",
                      description: err.message,
                      variant: "destructive",
                    }),
                }
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-300 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 transition cursor-pointer disabled:opacity-60"
          >
            {sent && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
            {sent ? "Email sent" : isPending ? "Sending..." : "Resend email"}
          </button>
          <Link
            href={APP_ROUTES.confirmAccount}
            className="inline-flex items-center rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-950 transition"
          >
            Enter code
          </Link>
        </div>
      </div>
    </div>
  );
}
