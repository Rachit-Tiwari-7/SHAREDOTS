import { describe, expect, it } from "vitest";
import { isJwtStructurallyValidAndUnexpired, resolveMiddlewareDecision } from "./middleware";
import { APP_ROUTES } from "./lib/routes";

function makeJwtWithExp(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ sub: "user-1", exp: expSeconds }));
  return `${header}.${payload}.signature`;
}

describe("Web Frontend Route Middleware", () => {
  it("redirects /signin alias to /login", () => {
    const decision = resolveMiddlewareDecision({
      pathname: "/signin",
      searchParams: new URLSearchParams(),
      hasAccessToken: false,
      requireDashboardAuth: false,
    });
    expect(decision).toEqual({ action: "redirect", destination: APP_ROUTES.login });
  });

  it("redirects /account alias to /home", () => {
    const decision = resolveMiddlewareDecision({
      pathname: "/account",
      searchParams: new URLSearchParams(),
      hasAccessToken: true,
      requireDashboardAuth: false,
    });
    expect(decision).toEqual({ action: "redirect", destination: APP_ROUTES.account });
  });

  it("protects /home and /sessions when unauthenticated", () => {
    expect(
      resolveMiddlewareDecision({
        pathname: "/home",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: APP_ROUTES.login });

    expect(
      resolveMiddlewareDecision({
        pathname: "/sessions",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: APP_ROUTES.login });
  });

  it("blocks demo mode from protected account routes (/home, /sessions) and allows /login", () => {
    expect(
      resolveMiddlewareDecision({
        pathname: "/home",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        isDemoMode: true,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: APP_ROUTES.login });

    expect(
      resolveMiddlewareDecision({
        pathname: "/sessions",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        isDemoMode: true,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: APP_ROUTES.login });

    expect(
      resolveMiddlewareDecision({
        pathname: "/login",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        isDemoMode: true,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "next" });

    expect(
      resolveMiddlewareDecision({
        pathname: "/dashboard",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        isDemoMode: true,
        requireDashboardAuth: true,
      }),
    ).toEqual({ action: "next" });
  });

  it("allows /dashboard in open/local mode and with CLI/TUI bridge room+token params", () => {
    expect(
      resolveMiddlewareDecision({
        pathname: "/dashboard",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "next" });

    expect(
      resolveMiddlewareDecision({
        pathname: "/dashboard",
        searchParams: new URLSearchParams("room=r1&token=t1"),
        hasAccessToken: false,
        requireDashboardAuth: true,
      }),
    ).toEqual({ action: "next" });

    expect(
      resolveMiddlewareDecision({
        pathname: "/dashboard",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        requireDashboardAuth: true,
      }),
    ).toEqual({ action: "redirect", destination: APP_ROUTES.login });

    expect(
      resolveMiddlewareDecision({
        pathname: "/dashboard",
        searchParams: new URLSearchParams("nav=help&section=help-ml-workspace"),
        hasAccessToken: false,
        requireDashboardAuth: true,
      }),
    ).toEqual({ action: "next" });

    expect(
      resolveMiddlewareDecision({
        pathname: "/dashboard",
        searchParams: new URLSearchParams("nav=workspace-guide&section=ws-guide-kaggle"),
        hasAccessToken: false,
        requireDashboardAuth: true,
      }),
    ).toEqual({ action: "next" });
  });

  it("redirects authenticated users away from auth routes to /dashboard", () => {
    for (const route of [
      APP_ROUTES.login,
      APP_ROUTES.signup,
      APP_ROUTES.confirmAccount,
      APP_ROUTES.forgotPassword,
      APP_ROUTES.resetPassword,
      APP_ROUTES.verifyMfa,
    ]) {
      expect(
        resolveMiddlewareDecision({
          pathname: route,
          searchParams: new URLSearchParams(),
          hasAccessToken: true,
          requireDashboardAuth: false,
        }),
      ).toEqual({ action: "redirect", destination: APP_ROUTES.dashboard });
    }
  });

  it("validates JWT structure and expiration accurately", () => {
    const nowMs = 1_700_000_000_000;
    const futureJwt = makeJwtWithExp(Math.floor(nowMs / 1000) + 3600);
    const expiredJwt = makeJwtWithExp(Math.floor(nowMs / 1000) - 10);

    expect(isJwtStructurallyValidAndUnexpired(futureJwt, nowMs)).toBe(true);
    expect(isJwtStructurallyValidAndUnexpired(expiredJwt, nowMs)).toBe(false);
    expect(isJwtStructurallyValidAndUnexpired("not-a-jwt", nowMs)).toBe(false);
    expect(isJwtStructurallyValidAndUnexpired("a.!!!.c", nowMs)).toBe(false);
  });
});
