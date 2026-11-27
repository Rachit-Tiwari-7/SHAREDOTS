import { describe, expect, it } from "vitest";
import { resolveMiddlewareDecision } from "./middleware";

describe("Web Frontend Route Middleware", () => {
  it("redirects /signin alias to /login", () => {
    const decision = resolveMiddlewareDecision({
      pathname: "/signin",
      searchParams: new URLSearchParams(),
      hasAccessToken: false,
      requireDashboardAuth: false,
    });
    expect(decision).toEqual({ action: "redirect", destination: "/login" });
  });

  it("redirects /account alias to /home", () => {
    const decision = resolveMiddlewareDecision({
      pathname: "/account",
      searchParams: new URLSearchParams(),
      hasAccessToken: true,
      requireDashboardAuth: false,
    });
    expect(decision).toEqual({ action: "redirect", destination: "/home" });
  });

  it("protects /home and /sessions when unauthenticated", () => {
    expect(
      resolveMiddlewareDecision({
        pathname: "/home",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: "/login" });

    expect(
      resolveMiddlewareDecision({
        pathname: "/sessions",
        searchParams: new URLSearchParams(),
        hasAccessToken: false,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: "/login" });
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
    ).toEqual({ action: "redirect", destination: "/login" });
  });

  it("redirects authenticated users away from /login to /home", () => {
    expect(
      resolveMiddlewareDecision({
        pathname: "/login",
        searchParams: new URLSearchParams(),
        hasAccessToken: true,
        requireDashboardAuth: false,
      }),
    ).toEqual({ action: "redirect", destination: "/home" });
  });
});
