import { NextRequest, NextResponse } from "next/server";
import {
  APP_ROUTES,
  AUTH_ROUTES,
  PROTECTED_ACCOUNT_ROUTES,
  isRoutePrefixMatch,
} from "./lib/routes";

export interface RouteDecision {
  action: "next" | "redirect";
  destination?: string;
}

export const ALLOW_JUDGE_BYPASS =
  process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN !== "false";

export function isJwtStructurallyValidAndUnexpired(token: string, nowMs = Date.now()): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const b64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp === "number" && payload.exp * 1000 < nowMs) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function resolveMiddlewareDecision(options: {
  pathname: string;
  searchParams: URLSearchParams;
  hasAccessToken: boolean;
  isDemoMode?: boolean;
  requireDashboardAuth: boolean;
}): RouteDecision {
  const {
    pathname,
    searchParams,
    hasAccessToken,
    isDemoMode = false,
    requireDashboardAuth,
  } = options;

  // Normalize legacy alias routes cleanly
  if (pathname === APP_ROUTES.signinAlias || pathname.startsWith(`${APP_ROUTES.signinAlias}/`)) {
    return { action: "redirect", destination: APP_ROUTES.login };
  }
  if (pathname === APP_ROUTES.accountAlias || pathname.startsWith(`${APP_ROUTES.accountAlias}/`)) {
    return { action: "redirect", destination: APP_ROUTES.account };
  }

  const isAccountProtected = isRoutePrefixMatch(pathname, PROTECTED_ACCOUNT_ROUTES);
  if (isAccountProtected && !hasAccessToken) {
    return { action: "redirect", destination: APP_ROUTES.login };
  }

  const isDashboardRoute =
    pathname === APP_ROUTES.dashboard || pathname.startsWith(`${APP_ROUTES.dashboard}/`);
  if (isDashboardRoute && requireDashboardAuth && !hasAccessToken && !isDemoMode) {
    const navParam = searchParams.get("nav");
    const isPublicDocsNav = navParam === "help" || navParam === "workspace-guide";
    const hasBridgeParams =
      Boolean(searchParams.get("room") || searchParams.get("roomId")) &&
      Boolean(searchParams.get("token") || searchParams.get("secret"));
    if (!hasBridgeParams && !isPublicDocsNav) {
      return { action: "redirect", destination: APP_ROUTES.login };
    }
  }

  const isAuthRoute = isRoutePrefixMatch(pathname, AUTH_ROUTES);
  if (isAuthRoute && hasAccessToken) {
    return { action: "redirect", destination: APP_ROUTES.dashboard };
  }

  return { action: "next" };
}

export function middleware(req: NextRequest) {
  const accessToken = req.cookies.get("accessToken")?.value;
  const refreshToken = req.cookies.get("refreshToken")?.value;
  const judgeMode = req.cookies.get("judgeMode")?.value === "1";

  const hasValidJwt =
    Boolean(accessToken && isJwtStructurallyValidAndUnexpired(accessToken)) ||
    Boolean(refreshToken && isJwtStructurallyValidAndUnexpired(refreshToken));

  const isAuthenticated = hasValidJwt;
  // An authenticated real session always takes precedence over Judge Bypass.
  const isDemoMode = !isAuthenticated && ALLOW_JUDGE_BYPASS && judgeMode;
  const requireDashboardAuth = process.env.NEXT_PUBLIC_REQUIRE_AUTH === "true";

  const decision = resolveMiddlewareDecision({
    pathname: req.nextUrl.pathname,
    searchParams: req.nextUrl.searchParams,
    hasAccessToken: isAuthenticated,
    isDemoMode,
    requireDashboardAuth,
  });

  if (decision.action === "redirect" && decision.destination) {
    const target = new URL(decision.destination, req.nextUrl);
    target.search = req.nextUrl.search;
    return NextResponse.redirect(target);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
