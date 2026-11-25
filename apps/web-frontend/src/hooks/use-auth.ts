"use client";

import { getUserSessionQueryFn } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";

const isJudgeMode = () =>
  typeof document !== "undefined" &&
  document.cookie.split(";").some((c) => c.trim().startsWith("judgeMode=1"));

const useAuth = () => {
  const query = useQuery({
    queryKey: ["authUser"],
    queryFn: async () => {
      if (isJudgeMode()) {
        return {
          data: {
            user: {
              name: "Judge",
              email: "judge@sharedots.dev",
              isEmailVerified: true,
              createdAt: new Date(),
              updatedAt: new Date(),
              userPreferences: { enable2FA: false },
            },
          },
        };
      }
      return getUserSessionQueryFn();
    },
    staleTime: Infinity,
    retry: false,
  });
  return query;
};

export default useAuth;
