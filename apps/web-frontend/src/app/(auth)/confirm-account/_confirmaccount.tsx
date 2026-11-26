"use client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { verifyEmailMutationFn } from "@/lib/api";
import { useMutation } from "@tanstack/react-query";
import { Loader, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

export default function ConfirmAccount() {
  const router = useRouter();

  const params = useSearchParams();
  const code = params.get("code");

  const { mutate, isPending } = useMutation({
    mutationFn: verifyEmailMutationFn,
  });

  const handleSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (!code) {
      toast({
        title: "Error",
        description: "Confirmation token not found",
        variant: "destructive",
      });
      return;
    }
    mutate(
      { code },

      {
        onSuccess: () => {
          toast({
            title: "Success",
            description: "Account confirmed successfully",
          });
          router.replace("/login");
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
          To confirm your account, please click the button below.
        </p>
      </div>
      <form onSubmit={handleSubmit}>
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

