"use client";
import React, { useCallback, useState } from "react";
import SessionItem from "./SessionItem";
import RevokeSessionDialog from "./_common/RevokeSessionDialog";
import { useMutation, useQuery } from "@tanstack/react-query";
import { sessionDelMutationFn, sessionsQueryFn } from "@/lib/api";
import { Loader } from "lucide-react";
import { useAuthContext } from "@/context/auth-provider";
import { toast } from "@/hooks/use-toast";
import { pushAppNotification } from "@/lib/notificationsStore";

type SessionLite = { _id: string; userAgent: string };

const Sessions = () => {
  const { user, isLoading: authLoading, isJudgeMode } = useAuthContext();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["sessions", user?.email || (isJudgeMode ? "judge" : "guest")],
    queryFn: async () => {
      if (!user) {
        return {
          message: isJudgeMode ? "Judge session active" : "Guest demo session active",
          sessions: [
            {
              _id: isJudgeMode ? "judge-session" : "guest-session",
              userId: isJudgeMode ? "judge" : "guest",
              userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Browser",
              createdAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 86400000).toISOString(),
              isCurrent: true,
            },
          ],
        };
      }
      return sessionsQueryFn();
    },
    enabled: !authLoading,
    staleTime: 30_000,
    retry: 1,
  });

  const { mutate, isPending, variables } = useMutation({
    mutationFn: sessionDelMutationFn,
  });

  const [sessionToRevoke, setSessionToRevoke] = useState<SessionLite | null>(
    null
  );

  const sessions = data?.sessions || [];

  const currentSession = sessions?.find((session) => session.isCurrent);
  const otherSessions = sessions?.filter(
    (session) => session.isCurrent !== true
  );

  const handleDelete = useCallback(
    (id: string) => {
      mutate(id, {
        onSuccess: () => {
          refetch();
          setSessionToRevoke(null);
          toast({
            title: "Success",
            description: "Session removed successfully",
          });
          pushAppNotification({
            kind: "warning",
            category: "security",
            title: "Active device session revoked",
            detail: `Terminated session ${id.slice(0, 10)}... from your Sharedots account.`,
            actionLabel: "Sessions",
            actionTarget: { type: "sidebar", nav: "sessions" },
          });
        },
        onError: (error) => {
          setSessionToRevoke(null);
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        },
      });
    },
    [mutate, refetch]
  );

  return (
    <div className="py-2">
      <div>
        <h3 className="text-base tracking-tight text-[#101828] font-bold mb-1">
          Active Sessions
        </h3>
        <p className="hidden md:block mb-6 max-w-xl text-xs text-[#64748B] font-normal leading-relaxed">
          Devices currently signed into your Sharedots account. You can sign out any active session below.
        </p>
        {authLoading || isLoading ? (
          <Loader size="35px" className="animate-spin" />
        ) : isError ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 max-w-xl flex items-center justify-between gap-3">
            <span>Unable to load active sessions right now. Ensure the auth backend is running.</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="rounded-t-xl max-w-xl">
            <div>
              <h5 className="text-base font-semibold">
                Current active session
              </h5>
              <p className="mb-6 text-sm text-[#0007149f]">
                You&apos;re logged into this Sharedots account on this device and are
                currently using it.
              </p>
            </div>
            <div className="w-full">
              {currentSession && (
                <div className="w-full py-2 border-b pb-5">
                  <SessionItem
                    userAgent={currentSession.userAgent}
                    date={currentSession.createdAt}
                    expiresAt={currentSession.expiresAt}
                    isCurrent={currentSession.isCurrent}
                  />
                </div>
              )}
              <div className="mt-4">
                <h5 className="text-base font-semibold">Other sessions</h5>
                {otherSessions && otherSessions.length > 0 ? (
                  <ul className="mt-4 w-full space-y-3 max-h-[400px] overflow-y-auto">
                    {otherSessions.map((session) => (
                      <li key={session._id}>
                        <SessionItem
                          deleting={isPending && variables === session._id}
                          userAgent={session.userAgent}
                          date={session.createdAt}
                          expiresAt={session.expiresAt}
                          onRemove={() =>
                            setSessionToRevoke({
                              _id: session._id,
                              userAgent: session.userAgent,
                            })
                          }
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    No other active sessions.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      <RevokeSessionDialog
        isOpen={!!sessionToRevoke}
        onOpenChange={(open) => {
          if (!open) setSessionToRevoke(null);
        }}
        isPending={isPending}
        onConfirm={() =>
          sessionToRevoke && handleDelete(sessionToRevoke._id)
        }
      />
    </div>
  );
};

export default Sessions;