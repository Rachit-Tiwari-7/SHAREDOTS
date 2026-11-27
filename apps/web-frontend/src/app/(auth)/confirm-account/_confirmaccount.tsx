"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { verifyEmailMutationFn } from "@/lib/api";
import { APP_ROUTES } from "@/lib/routes";
import { useMutation } from "@tanstack/react-query";
import { Loader, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

export default function ConfirmAccount() {
  const router = useRouter();

  const params = useSearchParams();
  const urlCode = params.get("code") || "";
  const [codeInput, setCodeInput] = useState(urlCode);

  useEffect(() => {
    if (urlCode) setCodeInput(urlCode);
  }, [urlCode]);

  const { mutate, isPending } = useMutation({
    mutationFn: verifyEmailMutationFn,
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

