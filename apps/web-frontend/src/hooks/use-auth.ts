"use client";

import { getUserSessionQueryFn } from "@/lib/api";
import { isJudgeModeCookie } from "@/lib/demo-profile";
import { useQuery } from "@tanstack/react-query";

const useAuth = () => {
  const judge = isJudgeModeCookie();
  const query = useQuery({
    queryKey: ["authUser", judge ? "judge" : "session"],
    queryFn: async () => {
      if (judge) {
        return {
          data: {
            user: null,
            isDemoMode: true,
          },
        };
      }
      return getUserSessionQueryFn();
    },
    staleTime: judge ? Infinity : 5 * 60 * 1000,
    retry: false,
  });
  return {
    ...query,
    isJudgeMode: judge,
  };
};

export default useAuth;
