export const APP_ROUTES = {
  home: "/",
  howItWorks: "/how-it-works",
  animatedExplainer: "/animated-explainer",
  login: "/login",
  signinAlias: "/signin",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  confirmAccount: "/confirm-account",
  verifyMfa: "/verify-mfa",
  account: "/home",
  accountAlias: "/account",
  sessions: "/sessions",
  dashboard: "/dashboard",
} as const;

export const EXTERNAL_ROUTES = {
  githubRepo: "https://github.com/Rachit-Tiwari-7/SHAREDOTS",
  githubStarsApi: "https://api.github.com/repos/Rachit-Tiwari-7/SHAREDOTS",
} as const;

export const PROTECTED_ACCOUNT_ROUTES = [
  APP_ROUTES.account,
  APP_ROUTES.accountAlias,
  APP_ROUTES.sessions,
] as const;

export const AUTH_ROUTES = [
  APP_ROUTES.login,
  APP_ROUTES.signup,
  APP_ROUTES.confirmAccount,
  APP_ROUTES.forgotPassword,
  APP_ROUTES.resetPassword,
  APP_ROUTES.verifyMfa,
] as const;

export const VALID_SIDEBAR_NAVS = [
  "account",
  "sessions",
  "servers",
  "reports",
  "backups",
  "workspace",
  "workspace-guide",
  "notifications",
  "finances",
  "settings",
  "help",
] as const;

export const VALID_TOP_TABS = [
  "overview",
  "processes",
  "firewall",
  "jobs",
  "workspace",
  "benchmarks",
  "logs",
] as const;

export type DashboardSidebarNav = (typeof VALID_SIDEBAR_NAVS)[number];
export type DashboardTopTab = (typeof VALID_TOP_TABS)[number];

export function isRoutePrefixMatch(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function parseDashboardTabParam(raw: string | null): DashboardTopTab | null {
  if (!raw) return null;
  if (raw === "studio") return "jobs";
  if (raw === "topology") return "processes";
  if (raw === "workers") return "firewall";
  return (VALID_TOP_TABS as readonly string[]).includes(raw) ? (raw as DashboardTopTab) : null;
}

export function parseDashboardNavParam(raw: string | null): DashboardSidebarNav | null {
  if (!raw) return null;
  return (VALID_SIDEBAR_NAVS as readonly string[]).includes(raw)
    ? (raw as DashboardSidebarNav)
    : null;
}
