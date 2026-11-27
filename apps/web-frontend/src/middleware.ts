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

export function resolveMiddlewareDecision(options: {
  pathname: string;
  searchParams: URLSearchParams;
  hasAccessToken: boolean;
  requireDashboardAuth: boolean;
}): RouteDecision {
  const { pathname, searchParams, hasAccessToken, requireDashboardAuth } = options;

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
  if (isDashboardRoute && requireDashboardAuth && !hasAccessToken) {
    const hasBridgeParams =
      Boolean(searchParams.get("room") || searchParams.get("roomId")) &&
      Boolean(searchParams.get("token") || searchParams.get("secret"));
    if (!hasBridgeParams) {
      return { action: "redirect", destination: APP_ROUTES.login };
    }
  }

  const isAuthRoute = isRoutePrefixMatch(pathname, AUTH_ROUTES);
  if (isAuthRoute && hasAccessToken) {
    return { action: "redirect", destination: APP_ROUTES.account };
  }

  return { action: "next" };
}

export function middleware(req: NextRequest) {
  const accessToken = Boolean(req.cookies.get("accessToken")?.value);
  const requireDashboardAuth = process.env.NEXT_PUBLIC_REQUIRE_AUTH === "true";

  const decision = resolveMiddlewareDecision({
    pathname: req.nextUrl.pathname,
    searchParams: req.nextUrl.searchParams,
    hasAccessToken: accessToken,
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
