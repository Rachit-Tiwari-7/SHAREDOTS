"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getUserSessionQueryFn } from "@/lib/api";
import { clearJudgeModeCookie, isJudgeModeCookie } from "@/lib/demo-profile";

const useAuth = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Wait until post-hydration mount before reading browser cookies so SSR and client first-pass render match 100%.
  const isJudgeMode = mounted ? isJudgeModeCookie() : false;

  const query = useQuery({
    queryKey: ["authUser", mounted ? (isJudgeMode ? "judge" : "session") : "ssr"],
    queryFn: async () => {
      if (isJudgeMode) {
        return {
          data: {
            user: null,
            isDemoMode: true,
            isJudgeMode: true,
          },
        };
      }
      const res = await getUserSessionQueryFn();
      if (res?.data?.user) {
        clearJudgeModeCookie();
      }
      return res;
    },
    enabled: mounted,
    staleTime: isJudgeMode ? Infinity : 5 * 60 * 1000,
    retry: false,
  });

  const isLoading = !mounted || (isJudgeMode ? false : query.isLoading);

  return {
    ...query,
    data: mounted ? query.data : undefined,
    error: mounted && !isJudgeMode ? query.error : null,
    isLoading,
    isJudgeMode: mounted ? isJudgeMode : false,
  };
};

export default useAuth;
