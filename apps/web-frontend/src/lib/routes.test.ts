import { describe, expect, it } from "vitest";
import {
  APP_ROUTES,
  AUTH_ROUTES,
  EXTERNAL_ROUTES,
  PROTECTED_ACCOUNT_ROUTES,
  VALID_SIDEBAR_NAVS,
  VALID_TOP_TABS,
  isRoutePrefixMatch,
  parseDashboardNavParam,
  parseDashboardTabParam,
} from "./routes";

describe("Frontend Route Helpers (APP_ROUTES)", () => {
  it("exposes public explainer and GitHub repository routes consistently", () => {
    expect(APP_ROUTES.howItWorks).toBe("/how-it-works");
    expect(APP_ROUTES.animatedExplainer).toBe("/animated-explainer");
    expect(EXTERNAL_ROUTES.githubRepo).toBe("https://github.com/Rachit-Tiwari-7/SHAREDOTS");
  });

  it("keeps protected and auth route lists disjoint", () => {
    const protectedSet = new Set<string>(PROTECTED_ACCOUNT_ROUTES);
    for (const authRoute of AUTH_ROUTES) {
      expect(protectedSet.has(authRoute)).toBe(false);
    }
    expect(protectedSet.has(APP_ROUTES.account)).toBe(true);
    expect(protectedSet.has(APP_ROUTES.sessions)).toBe(true);
  });

  it("matches exact routes and nested subpaths without matching unrelated siblings", () => {
    expect(isRoutePrefixMatch("/login", [APP_ROUTES.login])).toBe(true);
    expect(isRoutePrefixMatch("/login/callback", [APP_ROUTES.login])).toBe(true);
    expect(isRoutePrefixMatch("/login-help", [APP_ROUTES.login])).toBe(false);
  });

  it("parses valid sidebar nav params including account & sessions and rejects unknown values", () => {
    for (const nav of VALID_SIDEBAR_NAVS) {
      expect(parseDashboardNavParam(nav)).toBe(nav);
    }
    expect(parseDashboardNavParam("unknown-nav")).toBeNull();
    expect(parseDashboardNavParam(null)).toBeNull();
  });

  it("parses valid top tab params and legacy aliases", () => {
    for (const tab of VALID_TOP_TABS) {
      expect(parseDashboardTabParam(tab)).toBe(tab);
    }
    expect(parseDashboardTabParam("studio")).toBe("jobs");
    expect(parseDashboardTabParam("topology")).toBe("processes");
    expect(parseDashboardTabParam("workers")).toBe("firewall");
    expect(parseDashboardTabParam("nonexistent")).toBeNull();
  });
});
