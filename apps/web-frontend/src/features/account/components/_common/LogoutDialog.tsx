import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { logoutMutationFn } from "@/lib/api";
import { APP_ROUTES } from "@/lib/routes";
import { clearCachedTelemetry } from "@/lib/telemetryCacheStore";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useCallback } from "react";

const LogoutDialog = (props: {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  const { isOpen, setIsOpen } = props;

  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: logoutMutationFn,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["authUser"] });
      router.replace(APP_ROUTES.login);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleLogout = useCallback(() => {
    clearCachedTelemetry();
    const isJudge =
      typeof document !== "undefined" &&
      document.cookie.split(";").some((c) => c.trim().startsWith("judgeMode=1"));
    document.cookie = "accessToken=; path=/; max-age=0; SameSite=Lax";
    document.cookie = "judgeMode=; path=/; max-age=0; SameSite=Lax";
    if (isJudge) {
      queryClient.removeQueries({ queryKey: ["authUser"] });
      router.replace(APP_ROUTES.login);
      return;
    }
    mutate();
  }, [mutate, queryClient, router]);
  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Are you sure you want to log out?</DialogTitle>
            <DialogDescription>
              This will end your current session and you will need to log in
              again to access your account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              disabled={isPending}
              type="button"
              className="!text-white"
              onClick={handleLogout}
            >
              {isPending && <Loader className="animate-spin" />}
              Yes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default LogoutDialog;
