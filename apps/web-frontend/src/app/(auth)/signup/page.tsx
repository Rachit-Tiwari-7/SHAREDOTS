"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight, Eye, EyeOff, Loader2, MailCheckIcon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { registerMutationFn, resendVerificationMutationFn, verifyEmailMutationFn } from "@/lib/api";
import { clearJudgeModeCookie } from "@/lib/demo-profile";
import { clearCachedTelemetry } from "@/lib/telemetryCacheStore";
import { APP_ROUTES } from "@/lib/routes";
import { toast } from "@/hooks/use-toast";

export default function SignUp() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isVerifyRedirecting, setIsVerifyRedirecting] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: registerMutationFn,
  });

  const { mutate: verifyEmail, isPending: isVerifying } = useMutation({
    mutationFn: verifyEmailMutationFn,
  });

  const { mutate: resendEmail, isPending: isResending } = useMutation({
    mutationFn: resendVerificationMutationFn,
  });

  const formSchema = z
    .object({
      name: z.string().trim().min(1, {
        message: "Full name is required",
      }),
      email: z.string().trim().email().min(1, {
        message: "Valid email is required",
      }),
      password: z.string().trim().min(6, {
        message: "Password must be at least 6 characters",
      }),
      confirmPassword: z.string().min(1, {
        message: "Please confirm your password",
      }),
    })
    .refine((val) => val.password === val.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    mutate(values, {
      onSuccess: () => {
        clearJudgeModeCookie();
        clearCachedTelemetry();
        queryClient.clear();
        setIsSubmitted(true);
      },
      onError: (error) => {
        toast({
          title: "Registration Error",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = verificationCode.trim();
    if (!trimmed) {
      toast({
        title: "Verification code required",
        description: "Paste the verification code from your email.",
        variant: "destructive",
      });
      return;
    }
    verifyEmail(
      { code: trimmed },
      {
        onSuccess: () => {
          clearJudgeModeCookie();
          queryClient.clear();
          setIsVerifyRedirecting(true);
          toast({
            title: "Success",
            description: "Account confirmed successfully",
          });
          router.replace(APP_ROUTES.login);
        },
        onError: (error) => {
          toast({
            title: "Verification Error",
            description: error.message || "Invalid or expired verification code",
            variant: "destructive",
          });
        },
      }
    );
  };

  if (isSubmitted) {
    return (
      <div className="w-full bg-white rounded-2xl border border-gray-200/90 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center mb-4">
          <MailCheckIcon className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 tracking-tight mb-1.5">
          Check your email
        </h2>
        <p className="text-sm text-gray-500 mb-5 leading-relaxed max-w-xs">
          We&apos;ve sent a verification link and code to{" "}
          <span className="font-medium text-gray-900">{form.getValues().email}</span>.
        </p>
        <form onSubmit={handleVerifyCode} className="w-full space-y-2.5 mb-3 text-left">
          <Input
            type="text"
            value={verificationCode}
            onChange={(e) => setVerificationCode(e.target.value)}
            placeholder="Paste verification code from email"
            autoComplete="off"
            className="h-10 px-3.5 bg-white border border-gray-300 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 text-gray-900 placeholder:text-gray-400 rounded-lg text-sm font-mono transition-colors shadow-xs outline-none"
          />
          <Button
            type="submit"
            disabled={isVerifying || isVerifyRedirecting}
            aria-busy={isVerifying || isVerifyRedirecting}
            className="w-full h-10 bg-gray-900 hover:bg-black text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-80 disabled:cursor-wait"
          >
            {isVerifying || isVerifyRedirecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Verify email</span>
            )}
          </Button>
        </form>
        <div className="w-full flex items-center justify-between gap-2 mb-3">
          <button
            type="button"
            disabled={isResending}
            onClick={() =>
              resendEmail(
                { email: form.getValues().email },
                {
                  onSuccess: () =>
                    toast({ title: "Verification email resent", description: "Check your inbox for a fresh code." }),
                  onError: (err) =>
                    toast({ title: "Resend failed", description: err.message, variant: "destructive" }),
                }
              )
            }
            className="text-xs font-semibold text-gray-600 hover:text-gray-900 underline underline-offset-2 cursor-pointer disabled:opacity-50"
          >
            {isResending ? "Resending..." : "Resend verification email"}
          </button>
          <Link
            href={APP_ROUTES.confirmAccount}
            className="text-xs font-medium text-gray-500 hover:text-gray-800"
          >
            Open verification page
          </Link>
        </div>
        <Link href={APP_ROUTES.login} className="w-full">
          <Button
            type="button"
            variant="outline"
            className="w-full h-10 border-gray-300 text-gray-800 hover:bg-gray-50 font-medium rounded-lg text-sm transition-colors"
          >
            <span>Continue to login</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200/90 shadow-sm p-7 sm:p-8 text-gray-900">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Create your Sharedots account
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Already have an account?{" "}
          <Link
            href={APP_ROUTES.login}
            className="font-semibold text-gray-900 hover:underline underline-offset-4"
          >
            Log in
          </Link>
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="text-xs font-semibold text-gray-700">
                  Full name
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ada Lovelace"
                    className="h-10 px-3.5 bg-white border border-gray-300 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 text-gray-900 placeholder:text-gray-400 rounded-lg text-sm transition-colors shadow-xs outline-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs text-red-600 font-normal" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="text-xs font-semibold text-gray-700">
                  Work email
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="name@company.com"
                    autoComplete="email"
                    className="h-10 px-3.5 bg-white border border-gray-300 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 text-gray-900 placeholder:text-gray-400 rounded-lg text-sm transition-colors shadow-xs outline-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-xs text-red-600 font-normal" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="text-xs font-semibold text-gray-700">
                  Password
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      className="h-10 pl-3.5 pr-10 bg-white border border-gray-300 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 text-gray-900 placeholder:text-gray-400 rounded-lg text-sm transition-colors shadow-xs outline-none"
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </FormControl>
                <FormMessage className="text-xs text-red-600 font-normal" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="text-xs font-semibold text-gray-700">
                  Confirm password
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      className="h-10 pl-3.5 pr-10 bg-white border border-gray-300 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 text-gray-900 placeholder:text-gray-400 rounded-lg text-sm transition-colors shadow-xs outline-none"
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                      tabIndex={-1}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </FormControl>
                <FormMessage className="text-xs text-red-600 font-normal" />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="w-full h-10 mt-1 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-80 disabled:cursor-wait"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Creating account...</span>
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>
      </Form>

      {/* Professional non-overlapping divider */}
      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider select-none">
          Or continue with
        </span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* Social OAuth Buttons */}
      <div className="grid grid-cols-2 gap-3 w-full">
        <Button
          variant="outline"
          type="button"
          className="h-10 bg-white hover:bg-gray-50 border border-gray-300 hover:border-gray-400 text-gray-700 text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Google</span>
        </Button>

        <Button
          variant="outline"
          type="button"
          className="h-10 bg-white hover:bg-gray-50 border border-gray-300 hover:border-gray-400 text-gray-700 text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 .6-2.64 1.35-.57.65-1.06 1.71-.93 2.73 1.01.08 2.03-.48 2.65-1.23z" />
          </svg>
          <span>Apple</span>
        </Button>
      </div>

      {/* Footer */}
      <p className="text-[11px] text-gray-400 text-center mt-5 leading-relaxed">
        By signing up, you agree to our{" "}
        <a href="#" className="underline hover:text-gray-600 transition-colors">
          Terms of Service
        </a>{" "}
        and{" "}
        <a href="#" className="underline hover:text-gray-600 transition-colors">
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}

