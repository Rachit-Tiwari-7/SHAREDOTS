"use client";
import React, { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { Button } from "@/components/ui/button";
import { Loader } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { verifyMFALoginMutationFn } from "@/lib/api";
import { clearJudgeModeCookie } from "@/lib/demo-profile";
import { APP_ROUTES } from "@/lib/routes";
import { toast } from "@/hooks/use-toast";

const MFA_CHALLENGE_STORAGE_KEY = "sharedots_mfa_challenge";

const VerifyMfa = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const challengeParam = params.get("challenge");
  const challengeToken =
    challengeParam ||
    (typeof window !== "undefined"
      ? sessionStorage.getItem(MFA_CHALLENGE_STORAGE_KEY)
      : null);
  const [useBackupCode, setUseBackupCode] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: verifyMFALoginMutationFn,
  });

  const FormSchema = z.object({
    pin: z.string().trim().min(6, {
      message: useBackupCode
        ? "Enter your recovery backup code (e.g. ABCD-EF12)."
        : "Your one-time password must be 6 characters.",
    }),
  });

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      pin: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof FormSchema>) => {
    if (!challengeToken) {
      toast({
        title: "Session Expired",
        description: "Your MFA challenge is missing or expired. Please sign in again.",
        variant: "destructive",
      });
      router.replace(APP_ROUTES.login);
      return;
    }
    mutate(
      {
        code: values.pin,
        challengeToken,
      },
      {
        onSuccess: (response) => {
          clearJudgeModeCookie();
          if (typeof window !== "undefined") {
            sessionStorage.removeItem(MFA_CHALLENGE_STORAGE_KEY);
          }
          queryClient.clear();
          router.replace(APP_ROUTES.dashboard);
          toast({
            title: "Success",
            description: response?.data?.message,
          });
        },
        onError: (error) => {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200/90 shadow-sm p-7 sm:p-8 text-gray-900">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Multi-Factor Authentication
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Enter the code from your authenticator app.
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="pin"
            render={({ field }) => (
              <FormItem className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <FormLabel className="text-xs font-semibold text-gray-700">
                    {useBackupCode ? "Recovery backup code" : "One-time code"}
                  </FormLabel>
                  <button
                    type="button"
                    onClick={() => {
                      setUseBackupCode((v) => !v);
                      form.setValue("pin", "");
                      form.clearErrors("pin");
                    }}
                    className="text-xs font-medium text-gray-500 hover:text-gray-900 underline underline-offset-2 cursor-pointer"
                  >
                    {useBackupCode ? "Use authenticator code" : "Use a recovery code"}
                  </button>
                </div>
                <FormControl>
                  {useBackupCode ? (
                    <Input
                      placeholder="ABCD-EF12"
                      autoComplete="off"
                      className="h-10 px-3.5 bg-gray-50 border-gray-300 font-mono text-sm uppercase tracking-wider"
                      {...field}
                    />
                  ) : (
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
                          className="!w-14 !h-12 !text-lg bg-gray-50 border-gray-300"
                        />
                        <InputOTPSlot
                          index={1}
                          className="!w-14 !h-12 !text-lg bg-gray-50 border-gray-300"
                        />
                      </InputOTPGroup>
                      <InputOTPGroup>
                        <InputOTPSlot
                          index={2}
                          className="!w-14 !h-12 !text-lg bg-gray-50 border-gray-300"
                        />
                        <InputOTPSlot
                          index={3}
                          className="!w-14 !h-12 !text-lg bg-gray-50 border-gray-300"
                        />
                      </InputOTPGroup>
                      <InputOTPGroup>
                        <InputOTPSlot
                          index={4}
                          className="!w-14 !h-12 !text-lg bg-gray-50 border-gray-300"
                        />
                        <InputOTPSlot
                          index={5}
                          className="!w-14 !h-12 !text-lg bg-gray-50 border-gray-300"
                        />
                      </InputOTPGroup>
                    </InputOTP>
                  )}
                </FormControl>
                <FormMessage className="text-xs text-red-600 font-normal" />
              </FormItem>
            )}
          />
          <Button
            disabled={isPending}
            type="submit"
            className="w-full h-10 mt-1 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            {isPending && <Loader className="w-4 h-4 animate-spin" />}
            Continue
          </Button>
        </form>
      </Form>

      <div className="text-center mt-5">
        <button
          className="text-xs font-semibold text-gray-600 hover:text-gray-900 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          onClick={() => router.replace(APP_ROUTES.login)}
        >
          ← Return to sign in
        </button>
      </div>
    </div>
  );
};

export default VerifyMfa;

