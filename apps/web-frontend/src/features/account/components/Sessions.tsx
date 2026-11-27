"use client";
import React, { useCallback, useState } from "react";
import SessionItem from "./SessionItem";
import RevokeSessionDialog from "./_common/RevokeSessionDialog";
import { useMutation, useQuery } from "@tanstack/react-query";
import { sessionDelMutationFn, sessionsQueryFn } from "@/lib/api";
import { Loader } from "lucide-react";
import { toast } from "@/hooks/use-toast";

type SessionLite = { _id: string; userAgent: string };

const Sessions = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["sessions"],
    queryFn: sessionsQueryFn,
    staleTime: Infinity,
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
    <div className="via-root to-root rounded-xl bg-gradient-to-r p-0.5">
      <div className="rounded-[10px] p-6">
        <h3 className="text-xl tracking-[-0.16px] text-slate-12 font-bold mb-1">
          Sessions
        </h3>
        <p className="mb-6 max-w-xl text-sm text-[#0007149f] font-normal">
          Sessions are the devices you are using or that have used your Sharedots
          account. These are the sessions where your account is currently
          logged in. You can log out of each session.
        </p>
        {isLoading ? (
          <Loader size="35px" className="animate-spin" />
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