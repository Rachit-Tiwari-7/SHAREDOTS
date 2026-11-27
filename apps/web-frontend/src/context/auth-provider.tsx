"use client";

import useAuth from "@/hooks/use-auth";
import {
  type AuthMode,
  type AuthPresentation,
  clearJudgeModeCookie,
  resolveAuthPresentation,
} from "@/lib/demo-profile";
import React, { createContext, useContext, useEffect } from "react";

export type UserType = {
  name: string;
  email: string;
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  userPreferences: {
    enable2FA: boolean;
  };
};

type AuthContextType = {
  user?: UserType;
  error: any;
  isLoading: boolean;
  isFetching: boolean;
  isDemoMode: boolean;
  isJudgeMode: boolean;
  isBackendUnavailable: boolean;
  authMode: AuthMode;
  presentation: AuthPresentation;
  refetch: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function isUnauthorizedError(error: any): boolean {
  if (!error) return false;
  if (error.status === 401) return true;
  const code = String(error.errorCode || "");
  return (
    code === "AUTH_TOKEN_NOT_FOUND" ||
    code === "AUTH_UNAUTHORIZED_ACCESS" ||
    code === "AUTH_INVALID_TOKEN"
  );
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { data, error, isLoading, isFetching, isJudgeMode, refetch } = useAuth();
  const user: UserType | undefined = data?.data?.user ?? undefined;

  useEffect(() => {
    // Belt-and-suspenders: if an authenticated user profile is resolved, ensure judgeMode cookie is cleared.
    if (user) {
      clearJudgeModeCookie();
    }
  }, [user]);

  const isUnauthorized = isUnauthorizedError(error);
  const rawBackendUnavailable = Boolean(
    !isJudgeMode && !user && !isLoading && error && !isUnauthorized,
  );
  const presentation = resolveAuthPresentation({
    user,
    isLoading,
    isJudgeMode: Boolean(!user && isJudgeMode),
    isBackendUnavailable: rawBackendUnavailable,
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        error,
        isLoading,
        isFetching,
        isDemoMode: presentation.isDemoMode,
        isJudgeMode: presentation.isJudgeMode,
        isBackendUnavailable: presentation.isBackendUnavailable,
        authMode: presentation.authMode,
        presentation,
        refetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const conext = useContext(AuthContext);
  if (!conext) {
    throw new Error("useAuthContext must be used within a AuthProvider");
  }
  return conext;
};
