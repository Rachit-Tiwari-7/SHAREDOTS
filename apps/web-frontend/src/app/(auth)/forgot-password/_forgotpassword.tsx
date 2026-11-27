"use client";

import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader, Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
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
import { forgotPasswordMutationFn } from "@/lib/api";
import { APP_ROUTES } from "@/lib/routes";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import Link from "next/link";

export default function ForgotPassword() {
  const params = useSearchParams();
  const email = params.get("email");

  const [isSubmitted, setIsSubmitted] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: forgotPasswordMutationFn,
  });

  const formSchema = z.object({
    email: z.string().trim().email().min(1, {
      message: "Valid email is required",
    }),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: email || "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    mutate(values, {
      onSuccess: () => {
        setIsSubmitted(true);
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  if (isSubmitted) {
    return (
      <div className="w-full flex flex-col items-center justify-center text-center py-4">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center mb-4">
          <Mail className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-2">
          Check your email
        </h2>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          We&apos;ve sent a password reset link to{" "}
          <span className="text-gray-900 font-semibold">{form.getValues().email}</span>.
        </p>
        <Link href={APP_ROUTES.login} className="w-full">
          <Button className="w-full h-11 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-xl transition-all shadow-sm">
            <span>Back to login</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200/90 shadow-sm p-7 sm:p-8 text-gray-900">
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Reset password
        </h1>
        <p className="text-sm text-gray-500 mt-2">
          Enter your email to receive a password reset link.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="space-y-1.5">
                <FormLabel className="text-xs font-semibold text-gray-700">
                  Email address
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="name@company.com"
                    autoComplete="email"
                    className="h-10 px-3.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 hover:border-gray-400 focus-visible:border-gray-900 focus-visible:ring-1 focus-visible:ring-gray-900 transition-colors shadow-xs outline-none"
                    {...field}
                  />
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
            {isPending ? <Loader className="w-4 h-4 animate-spin" /> : "Send reset link"}
          </Button>
        </form>
      </Form>

      <div className="text-center mt-6">
        <Link
          href={APP_ROUTES.login}
          className="text-xs font-semibold text-gray-600 hover:text-gray-900 transition-colors inline-flex items-center gap-1.5"
        >
          ← Back to login
        </Link>
      </div>
    </div>
  );
}
