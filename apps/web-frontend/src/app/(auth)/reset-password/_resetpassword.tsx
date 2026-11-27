"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSearchParams, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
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
import { ArrowLeft, Eye, EyeOff, Frown, Loader } from "lucide-react";
import Link from "next/link";
import { resetPasswordMutationFn } from "@/lib/api";
import { APP_ROUTES } from "@/lib/routes";
import { toast } from "@/hooks/use-toast";

export default function ResetPassword() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();

  const params = useSearchParams();
  const code = params.get("code");
  const exp = Number(params.get("exp"));
  const now = Date.now();

  const isValid = code && exp && exp > now;

  const { mutate, isPending } = useMutation({
    mutationFn: resetPasswordMutationFn,
  });

  const formSchema = z
    .object({
      password: z.string().trim().min(6, {
        message: "Password must be at least 6 characters",
      }),
      confirmPassword: z.string().trim().min(1, {
        message: "Confirm password is required",
      }),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (!code) {
      toast({
        title: "Error",
        description: "Invalid or expired reset code",
        variant: "destructive",
      });
      return;
    }
    mutate(
      { password: values.password, verificationCode: code },
      {
        onSuccess: () => {
          toast({
            title: "Success",
            description: "Password reset successfully",
          });
          router.replace(APP_ROUTES.login);
        },
        onError: (error) => {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200/90 shadow-sm p-7 sm:p-8 text-gray-900">
      {isValid ? (
        <div>
          <div className="mb-7 text-center">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Set new password
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              Your new password must be at least 6 characters.
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-xs font-semibold text-gray-700">
                      New password
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="••••••••••••"
                          type={showPassword ? "text" : "password"}
                          className="h-10 pl-3.5 pr-10 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 transition-colors shadow-xs outline-none"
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
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-xs font-semibold text-gray-700">
                      Confirm new password
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="••••••••••••"
                          type={showConfirmPassword ? "text" : "password"}
                          className="h-10 pl-3.5 pr-10 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 transition-colors shadow-xs outline-none"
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
                className="w-full h-10 mt-2 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {isPending ? <Loader className="w-4 h-4 animate-spin" /> : "Update password"}
              </Button>
            </form>
          </Form>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center justify-center text-center py-4">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 border border-red-200/60 flex items-center justify-center mb-4">
            <Frown className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-2">
            Invalid or expired link
          </h2>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed max-w-xs">
            This password reset link is invalid or has expired. Please request a new one.
          </p>
          <Link href={APP_ROUTES.forgotPassword} className="w-full">
            <Button className="w-full h-10 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors shadow-xs">
              <ArrowLeft className="w-4 h-4 mr-2" />
              <span>Request new link</span>
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
