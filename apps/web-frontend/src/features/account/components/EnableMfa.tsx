"use client";
import React, { useCallback, useState } from "react";
import { z } from "zod";
import { Check, Copy, Loader } from "lucide-react";
import { useForm } from "react-hook-form";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { zodResolver } from "@hookform/resolvers/zod";
import { pushAppNotification } from "@/lib/notificationsStore";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuthContext } from "@/context/auth-provider";
import { clearJudgeModeCookie } from "@/lib/demo-profile";
import { APP_ROUTES } from "@/lib/routes";
import { useQuery, useMutation } from "@tanstack/react-query";
import { mfaSetupQueryFn, mfaType, regenerateBackupCodesMutationFn, verifyMFAMutationFn } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import RevokeMfa from "./_common/RevokeMfa";

const EnableMfa = () => {
  const { user, isLoading: authLoading, isJudgeMode, refetch } = useAuthContext();
  const [showKey, setShowKey] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["mfa-setup", user?.email],
    queryFn: mfaSetupQueryFn,
    enabled: isOpen,
    staleTime: 0,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: verifyMFAMutationFn,
  });

  const { mutate: regenerateCodes, isPending: isRegenerating } = useMutation({
    mutationFn: regenerateBackupCodesMutationFn,
  });

  const mfaData = data ?? ({} as mfaType);

  const FormSchema = z.object({
    pin: z.string().min(6, {
      message: "Your one-time password must be 6 characters.",
    }),
  });

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      pin: "",
    },
  });

  function onSubmit(values: z.infer<typeof FormSchema>) {
    const data = {
      code: values.pin,
      secretKey: mfaData.secret,
    };
    mutate(data, {
      onSuccess: (response: any) => {
        refetch();
        setIsOpen(false);
        const generated = response?.data?.backupCodes || response?.backupCodes;
        if (Array.isArray(generated) && generated.length > 0) {
          setBackupCodes(generated);
        }
        toast({
          title: "Success",
          description: response?.data?.message || response?.message || "MFA enabled",
        });
        pushAppNotification({
          kind: "success",
          category: "security",
          title: "Two-Factor Authentication enabled",
          detail: "TOTP authenticator protection and single-use backup codes are now active.",
          actionLabel: "Security & 2FA",
          actionTarget: { type: "sidebar", nav: "account" },
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  }
  const onCopy = useCallback((value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
  }, []);

  return (
    <div className="py-2">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <h3 className="text-base tracking-tight text-[#101828] font-bold">
            Multi-Factor Authentication (MFA)
          </h3>
          {user?.userPreferences?.enable2FA && (
            <span className="select-none whitespace-nowrap font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] h-5 px-2 rounded-full inline-flex items-center">
              Enabled
            </span>
          )}
        </div>

        <p className="hidden md:block pb-4 text-xs text-[#64748B] font-normal">
          Protect your Sharedots account by adding an extra verification step with an authenticator app.
        </p>
        {!authLoading && !user ? (
          <div className="rounded-xl border border-[#EAECF0] bg-[#F8FAFC] p-4 text-xs text-[#475467] max-w-md space-y-3">
            <p>
              {isJudgeMode
                ? "Two-Factor Authentication is only available for registered Sharedots accounts (currently in Judge Bypass preview)."
                : "Sign in with a registered Sharedots account to enable 2FA and manage recovery backup codes."}
            </p>
            <Link
              href={APP_ROUTES.login}
              onClick={() => clearJudgeModeCookie()}
              className="inline-flex items-center rounded-lg bg-[#153026] px-3 py-1.5 text-xs font-semibold text-[#B9F046] hover:bg-[#1e4235] transition-colors"
            >
              Sign in with account
            </Link>
          </div>
        ) : user?.userPreferences?.enable2FA ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <RevokeMfa />
              <Button
                type="button"
                variant="outline"
                disabled={isRegenerating}
                onClick={() =>
                  regenerateCodes(undefined, {
                    onSuccess: (res) => {
                      const nextCodes = res?.data?.backupCodes;
                      if (Array.isArray(nextCodes)) setBackupCodes(nextCodes);
                      toast({ title: "Backup codes regenerated", description: "Save your new single-use recovery codes below." });
                      pushAppNotification({
                        kind: "info",
                        category: "security",
                        title: "Regenerated 2FA recovery codes",
                        detail: "Previous single-use recovery codes were invalidated.",
                        actionLabel: "Security & 2FA",
                        actionTarget: { type: "sidebar", nav: "account" },
                      });
                    },
                    onError: (err) =>
                      toast({ title: "Error", description: err.message, variant: "destructive" }),
                  })
                }
                className="h-[35px] text-xs font-semibold"
              >
                {isRegenerating ? "Generating..." : "Generate Recovery Codes"}
              </Button>
            </div>
            {backupCodes && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-2.5 max-w-md">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-amber-950">Single-use Recovery Backup Codes</p>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(backupCodes.join("\n"));
                      setCopiedCodes(true);
                      setTimeout(() => setCopiedCodes(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 hover:underline cursor-pointer"
                  >
                    {copiedCodes ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCodes ? "Copied" : "Copy all"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-xs text-amber-950">
                  {backupCodes.map((c) => (
                    <div key={c} className="rounded bg-white border border-amber-200/80 px-2.5 py-1 text-center font-semibold">
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <Dialog
            modal
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              if (!open) setBackupCodes(null);
            }}
          >
            <DialogTrigger asChild>
              <Button disabled={isLoading} className="h-[35px] text-white">
                Enable MFA
              </Button>
            </DialogTrigger>
            <DialogContent className="!gap-0">
              <DialogHeader>
                <DialogTitle className="text-[17px] text-slate-12 font-semibold">
                  Setup Multi-Factor Authentication
                </DialogTitle>
              </DialogHeader>
              <div className="">
                <p className="mt-6 text-sm text-[#0007149f] font-bold">
                  Scan the QR code
                </p>
                <span className="text-sm text-[#0007149f] font-normal">
                  Use an app like{" "}
                  <a
                    className="!text-primary underline decoration-primary decoration-1 underline-offset-2 transition duration-200 ease-in-out hover:decoration-blue-11"
                    rel="noopener noreferrer"
                    target="_blank"
                    href="https://support.1password.com/one-time-passwords/"
                  >
                    1Password
                  </a>{" "}
                  or{" "}
                  <a
                    className="!text-primary underline decoration-primary decoration-1 underline-offset-2 transition duration-200 ease-in-out hover:decoration-blue-11"
                    rel="noopener noreferrer"
                    target="_blank"
                    href="https://safety.google/authentication/"
                  >
                    Google Authenticator
                  </a>{" "}
                  to scan the QR code below.
                </span>
              </div>
              <div className="mt-4 flex flex-row items-center gap-4">
                <div className=" shrink-0 rounded-md border p-2  border-[#0009321f] bg-white">
                  {isLoading || !mfaData?.qrImageUrl ? (
                    <Skeleton className="w-[160px] h-[160px]" />
                  ) : (
                    <img
                      alt="QR code"
                      decoding="async"
                      src={mfaData.qrImageUrl}
                      width="160"
                      height="160"
                      className="rounded-md"
                    />
                  )}
                </div>

                {showKey ? (
                  <div className="w-full">
                    <div
                      className="flex items-center gap-1
                              text-sm text-[#0007149f] font-normal"
                    >
                      <span>Copy setup key</span>
                      <button
                        disabled={copied}
                        onClick={() => onCopy(mfaData?.secret || "")}
                      >
                        {copied ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-sm block truncate w-[200px] text-black">
                      {mfaData?.secret}
                    </p>
                  </div>
                ) : (
                  <span className="text-sm text-[#0007149f] font-normal">
                    Can't scan the code?
                    <button
                      className="block text-primary transition duration-200 ease-in-out hover:underline"
                      type="button"
                      onClick={() => setShowKey(true)}
                    >
                      View the Setup Key
                    </button>
                  </span>
                )}
              </div>

              <div className="mt-8 border-t">
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="w-full mt-6 flex flex-col gap-4 "
                  >
                    <FormField
                      control={form.control}
                      name="pin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm mb-1 text-slate-11 font-bold">
                            Then enter the code
                          </FormLabel>
                          <FormControl>
                            <InputOTP
                              className="!text-lg flex items-center"
                              maxLength={6}
                              pattern={REGEXP_ONLY_DIGITS}
                              {...field}
                              style={{ justifyContent: "center" }}
                            >
                              <InputOTPGroup>
                                <InputOTPSlot
                                  index={0}
                                  className="!w-14 !h-12 !text-lg"
                                />
                                <InputOTPSlot
                                  index={1}
                                  className="!w-14 !h-12 !text-lg"
                                />
                              </InputOTPGroup>
                              <InputOTPGroup>
                                <InputOTPSlot
                                  index={2}
                                  className="!w-14 !h-12 !text-lg"
                                />
                                <InputOTPSlot
                                  index={3}
                                  className="!w-14 !h-12 !text-lg"
                                />
                              </InputOTPGroup>
                              <InputOTPGroup>
                                <InputOTPSlot
                                  index={4}
                                  className="!w-14 !h-12 !text-lg"
                                />
                                <InputOTPSlot
                                  index={5}
                                  className="!w-14 !h-12 !text-lg"
                                />
                              </InputOTPGroup>
                            </InputOTP>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button disabled={isPending} className="w-full h-[40px]">
                      {isPending && <Loader className="animate-spin" />}
                      Verify
                    </Button>
                  </form>
                </Form>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
};

export default EnableMfa;
