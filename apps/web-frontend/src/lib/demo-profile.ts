export type AuthMode = "loading" | "authenticated" | "judge" | "guest" | "unavailable";

export interface AuthUserSummary {
  name: string;
  email: string;
  isEmailVerified?: boolean;
  userPreferences?: {
    enable2FA?: boolean;
  };
}

export interface AuthPresentation {
  authMode: AuthMode;
  displayName: string;
  displayEmail: string;
  avatarSeed: string;
  badgeLabel: string | null;
  isDemoMode: boolean;
  isJudgeMode: boolean;
  isBackendUnavailable: boolean;
}

export const JUDGE_PROFILE = {
  name: "Judge",
  email: "judge@sharedots.dev",
  roleLabel: "Judge",
  isEmailVerified: true,
  userPreferences: {
    enable2FA: false,
  },
} as const;

export const DEMO_PROFILE = {
  name: "Sharedots Demo",
  email: "demo@sharedots.dev",
  roleLabel: "Guest Demo",
  isEmailVerified: true,
  userPreferences: {
    enable2FA: false,
  },
} as const;

/**
 * Controls whether 1-click Judge Bypass is enabled.
 * Enabled by default in both dev and production demo deployments unless explicitly set to "false".
 */
export function isJudgeBypassEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN !== "false";
}

export function isJudgeModeCookie(): boolean {
  if (typeof document === "undefined" || !isJudgeBypassEnabled()) return false;
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === "judgeMode=1");
}

export function enableJudgeModeCookie(): void {
  if (typeof document === "undefined" || !isJudgeBypassEnabled()) return;
  document.cookie = "judgeMode=1; path=/; max-age=86400; SameSite=Lax";
}

export function clearJudgeModeCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = "judgeMode=; path=/; max-age=0; SameSite=Lax";
}

/**
 * Resolves the UI profile strictly separating:
 * 1. Loading / SSR hydration (deterministic across SSR and first client render)
 * 2. Real authenticated account (never overridden by judge or demo fallbacks)
 * 3. Explicit Judge Bypass (only when `judgeMode=1` cookie is active without a real user)
 * 4. Auth backend outage on unauthenticated check
 * 5. Unauthenticated Guest Demo (zero-error read-only view without bypass)
 */
export function resolveAuthPresentation(params: {
  user?: AuthUserSummary;
  isLoading: boolean;
  isJudgeMode: boolean;
  isBackendUnavailable: boolean;
}): AuthPresentation {
  const { user, isLoading, isJudgeMode, isBackendUnavailable } = params;

  if (isLoading) {
    return {
      authMode: "loading",
      displayName: "Loading profile...",
      displayEmail: "Checking session...",
      avatarSeed: DEMO_PROFILE.email,
      badgeLabel: null,
      isDemoMode: false,
      isJudgeMode: false,
      isBackendUnavailable: false,
    };
  }

  if (user) {
    return {
      authMode: "authenticated",
      displayName: user.name,
      displayEmail: user.email,
      avatarSeed: user.email || user.name,
      badgeLabel: user.userPreferences?.enable2FA ? "MFA On" : "MFA Off",
      isDemoMode: false,
      isJudgeMode: false,
      isBackendUnavailable: false,
    };
  }

  if (isJudgeMode && isJudgeBypassEnabled()) {
    return {
      authMode: "judge",
      displayName: JUDGE_PROFILE.name,
      displayEmail: JUDGE_PROFILE.email,
      avatarSeed: JUDGE_PROFILE.email,
      badgeLabel: JUDGE_PROFILE.roleLabel,
      isDemoMode: true,
      isJudgeMode: true,
      isBackendUnavailable: false,
    };
  }

  if (isBackendUnavailable) {
    return {
      authMode: "unavailable",
      displayName: "Session unavailable",
      displayEmail: "Auth backend offline",
      avatarSeed: DEMO_PROFILE.email,
      badgeLabel: null,
      isDemoMode: false,
      isJudgeMode: false,
      isBackendUnavailable: true,
    };
  }

  return {
    authMode: "guest",
    displayName: DEMO_PROFILE.name,
    displayEmail: DEMO_PROFILE.email,
    avatarSeed: DEMO_PROFILE.email,
    badgeLabel: DEMO_PROFILE.roleLabel,
    isDemoMode: true,
    isJudgeMode: false,
    isBackendUnavailable: false,
  };
}
