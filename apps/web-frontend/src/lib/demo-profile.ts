export const DEMO_PROFILE = {
  name: "Sharedots Demo",
  email: "demo@sharedots.dev",
  roleLabel: "Read-only Demo",
  isEmailVerified: true,
  userPreferences: {
    enable2FA: false,
  },
} as const;

export function isJudgeModeCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === "judgeMode=1");
}

export function clearJudgeModeCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = "judgeMode=; path=/; max-age=0; SameSite=Lax";
}
