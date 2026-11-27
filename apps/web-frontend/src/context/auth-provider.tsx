"use client";

import useAuth from "@/hooks/use-auth";
import React, { createContext, useContext } from "react";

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
  isBackendUnavailable: boolean;
  refetch: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isUnauthorizedError(error: any): boolean {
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

  const isUnauthorized = isUnauthorizedError(error);
  const isBackendUnavailable = Boolean(!isJudgeMode && !user && !isLoading && error && !isUnauthorized);
  const isDemoMode = Boolean(isJudgeMode || (!isLoading && !user && !isBackendUnavailable));

  return (
    <AuthContext.Provider
      value={{
        user,
        error,
        isLoading,
        isFetching,
        isDemoMode,
        isBackendUnavailable,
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
