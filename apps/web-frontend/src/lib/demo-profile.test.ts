import { afterEach, describe, expect, it } from "vitest";
import {
  DEMO_PROFILE,
  JUDGE_PROFILE,
  isJudgeBypassEnabled,
  resolveAuthPresentation,
} from "./demo-profile";

describe("Auth Presentation & Judge Bypass Separation", () => {
  const originalEnv = process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN;
    } else {
      process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN = originalEnv;
    }
  });

  it("returns identical deterministic loading state regardless of judge cookie during SSR/hydration", () => {
    const serverState = resolveAuthPresentation({
      user: undefined,
      isLoading: true,
      isJudgeMode: false,
      isBackendUnavailable: false,
    });
    const clientHydrationState = resolveAuthPresentation({
      user: undefined,
      isLoading: true,
      isJudgeMode: true,
      isBackendUnavailable: false,
    });

    expect(clientHydrationState).toEqual(serverState);
    expect(serverState).toEqual({
      authMode: "loading",
      displayName: "Loading profile...",
      displayEmail: "Checking session...",
      avatarSeed: DEMO_PROFILE.email,
      badgeLabel: null,
      isDemoMode: false,
      isJudgeMode: false,
      isBackendUnavailable: false,
    });
  });

  it("always shows real user name and email when authenticated, never judge/demo hardcoded profile", () => {
    const state = resolveAuthPresentation({
      user: {
        name: "Riki Kumkar",
        email: "rikikumkar@gmail.com",
        isEmailVerified: true,
        userPreferences: { enable2FA: true },
      },
      isLoading: false,
      isJudgeMode: true,
      isBackendUnavailable: false,
    });

    expect(state).toEqual({
      authMode: "authenticated",
      displayName: "Riki Kumkar",
      displayEmail: "rikikumkar@gmail.com",
      avatarSeed: "rikikumkar@gmail.com",
      badgeLabel: "MFA On",
      isDemoMode: false,
      isJudgeMode: false,
      isBackendUnavailable: false,
    });
  });

  it("shows hardcoded Judge profile when Judge Bypass is active without a logged-in user", () => {
    const state = resolveAuthPresentation({
      user: undefined,
      isLoading: false,
      isJudgeMode: true,
      isBackendUnavailable: false,
    });

    expect(state).toEqual({
      authMode: "judge",
      displayName: JUDGE_PROFILE.name,
      displayEmail: JUDGE_PROFILE.email,
      avatarSeed: JUDGE_PROFILE.email,
      badgeLabel: JUDGE_PROFILE.roleLabel,
      isDemoMode: true,
      isJudgeMode: true,
      isBackendUnavailable: false,
    });
  });

  it("shows Guest Demo cleanly without errors when visiting without bypass and without login", () => {
    const state = resolveAuthPresentation({
      user: undefined,
      isLoading: false,
      isJudgeMode: false,
      isBackendUnavailable: false,
    });

    expect(state).toEqual({
      authMode: "guest",
      displayName: DEMO_PROFILE.name,
      displayEmail: DEMO_PROFILE.email,
      avatarSeed: DEMO_PROFILE.email,
      badgeLabel: DEMO_PROFILE.roleLabel,
      isDemoMode: true,
      isJudgeMode: false,
      isBackendUnavailable: false,
    });
  });

  it("supports Judge Bypass in prod by default and allows explicit opt-out via NEXT_PUBLIC_ALLOW_JUDGE_LOGIN=false", () => {
    delete process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN;
    expect(isJudgeBypassEnabled()).toBe(true);

    process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN = "false";
    expect(isJudgeBypassEnabled()).toBe(false);
    const blockedJudgeState = resolveAuthPresentation({
      user: undefined,
      isLoading: false,
      isJudgeMode: true,
      isBackendUnavailable: false,
    });
    expect(blockedJudgeState.authMode).toBe("guest");
    expect(blockedJudgeState.isJudgeMode).toBe(false);
  });
});
