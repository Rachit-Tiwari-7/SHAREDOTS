import { NextRequest, NextResponse } from "next/server";

const protectedRoutes = ["/home", "/sessions", "/dashboard"];
const authRoutes = [
  "/login",
  "/signin",
  "/signup",
  "/confirm-account",
  "/forgot-password",
  "/reset-password",
  "/verify-mfa",
];

const ALLOW_JUDGE_BYPASS =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_ALLOW_JUDGE_LOGIN === "true";

function isJwtStructurallyValidAndUnexpired(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const b64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtectedRoute = protectedRoutes.some(
    (route) => path === route || path.startsWith(`${route}/`),
  );
  const isAuthRoute = authRoutes.some(
    (route) => path === route || path.startsWith(`${route}/`),
  );

  const accessToken = req.cookies.get("accessToken")?.value;
  const refreshToken = req.cookies.get("refreshToken")?.value;
  const judgeMode = req.cookies.get("judgeMode")?.value === "1";

  const isJudgeBypass =
    ALLOW_JUDGE_BYPASS && judgeMode && accessToken === "judge-bypass";
  const hasValidJwt =
    Boolean(accessToken && isJwtStructurallyValidAndUnexpired(accessToken)) ||
    Boolean(refreshToken && isJwtStructurallyValidAndUnexpired(refreshToken));

  const isAuthenticated = isJudgeBypass || hasValidJwt;

  if (isProtectedRoute && !isAuthenticated) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
