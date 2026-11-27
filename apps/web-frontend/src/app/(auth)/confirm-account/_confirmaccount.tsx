"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { resendVerificationMutationFn, verifyEmailMutationFn } from "@/lib/api";
import { clearJudgeModeCookie } from "@/lib/demo-profile";
import { APP_ROUTES } from "@/lib/routes";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

export default function ConfirmAccount() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const params = useSearchParams();
  const urlCode = params.get("code") || "";
  const [codeInput, setCodeInput] = useState(urlCode);
  const [showResend, setShowResend] = useState(false);
  const [resendEmail, setResendEmail] = useState("");

  useEffect(() => {
    if (urlCode) setCodeInput(urlCode);
  }, [urlCode]);

  const { mutate, isPending } = useMutation({
    mutationFn: verifyEmailMutationFn,
  });

  const { mutate: resendMutate, isPending: isResending } = useMutation({
    mutationFn: resendVerificationMutationFn,
  });

  const handleSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      toast({
        title: "Error",
        description: "Please enter your email verification code",
        variant: "destructive",
      });
      return;
    }
    mutate(
      { code: trimmed },
      {
        onSuccess: () => {
          clearJudgeModeCookie();
          queryClient.clear();
          toast({
            title: "Success",
            description: "Account confirmed successfully",
          });
          router.replace(APP_ROUTES.login);
        },
        onError: (error) => {
          toast({
            title: "Error",
            description: error.message || "Something went wrong",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200/90 shadow-sm p-7 sm:p-8 text-gray-900">
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Account confirmation
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          {urlCode
            ? "To confirm your Sharedots account, verify the code below."
            : "Paste the verification code from your email to confirm your account."}
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5 text-left">
          <Label htmlFor="verification-code" className="text-xs font-semibold text-gray-700">
            Verification code
          </Label>
          <Input
            id="verification-code"
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Paste verification code from email"
            autoComplete="off"
            className="h-10 px-3.5 bg-white border border-gray-300 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 text-gray-900 placeholder:text-gray-400 rounded-lg text-sm font-mono transition-colors shadow-xs outline-none"
          />
        </div>
        <Button
          disabled={isPending}
          type="submit"
          className="w-full h-10 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          {isPending && <Loader className="w-4 h-4 animate-spin" />}
          Confirm account
        </Button>
      </form>

      <div className="mt-4 pt-4 border-t border-gray-100 text-center">
        {!showResend ? (
          <button
            type="button"
            onClick={() => setShowResend(true)}
            className="text-xs font-semibold text-gray-600 hover:text-gray-900 underline underline-offset-2 cursor-pointer"
          >
            Didn&apos;t receive a code? Resend verification email
          </button>
        ) : (
          <div className="space-y-2 text-left">
            <Label htmlFor="resend-email" className="text-xs font-semibold text-gray-700">
              Account email
            </Label>
            <div className="flex gap-2">
              <Input
                id="resend-email"
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="name@company.com"
                className="h-9 bg-white border-gray-300 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                disabled={isResending || !resendEmail.trim()}
                onClick={() =>
                  resendMutate(
                    { email: resendEmail.trim() },
                    {
                      onSuccess: () => {
                        toast({ title: "Verification email sent", description: "Check your inbox for the new code." });
                        setShowResend(false);
                      },
                      onError: (err) =>
                        toast({ title: "Resend error", description: err.message, variant: "destructive" }),
                    }
                  )
                }
                className="h-9 text-xs shrink-0"
              >
                {isResending ? "Sending..." : "Resend"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-5 text-[11px] text-gray-400 text-center leading-relaxed">
        If you have any issues confirming your account, contact{" "}
        <a
          className="underline hover:text-gray-600 transition-colors"
          href="#"
        >
          support@sharedots.dev
        </a>
        .
      </p>
    </div>
  );
}

