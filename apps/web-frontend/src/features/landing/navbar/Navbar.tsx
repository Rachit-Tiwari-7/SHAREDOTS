"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import useAuth from "@/hooks/use-auth";
import { CircuitLogoSvg } from "@/components/logo";
import { GitHubStarsButton } from "@/components/GitHubStarsButton";
import { APP_ROUTES } from "@/lib/routes";

const NAV_ITEMS = [
  { hash: "#hiwSection", label: "How It Works" },
  { hash: "#features", label: "Features" },
  { hash: "#platform", label: "Platform" },
  { hash: "#download", label: "Download" },
  { hash: "#footer", label: "Contact" },
] as const;

const ROUTE_NAV_LINKS = [
  { href: APP_ROUTES.howItWorks, label: "RemoteDots AI Guide" },
  { href: APP_ROUTES.animatedExplainer, label: "Animated Explainer" },
] as const;

export default function Navbar() {
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const pathname = usePathname();
  const { data } = useAuth();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isAuthenticated = mounted && Boolean(data?.data?.user);
  const isHome = pathname === APP_ROUTES.home;
  const routeForHash = (hash: string) => (isHome ? hash : `${APP_ROUTES.home}${hash}`);

  return (
    <header className={`site-nav${mobileOpen ? " is-mobile-open" : ""}`} data-nav-shell="">
      <nav className="navbar" aria-label="Main">
        <div className="navbar-inner">
          <Link href={APP_ROUTES.home} className="navbar-logo" aria-label="Sharedots">
            <span className="navbar-logo-wordmark">
              <span className="inline-flex items-center gap-2.5 leading-none">
                <CircuitLogoSvg size="30px" />
                <span className="font-bold text-lg leading-none tracking-wider text-white translate-y-[1px]">
                  Sharedots
                </span>
              </span>
            </span>
            <CircuitLogoSvg size="30px" className="navbar-logo-symbol" />
          </Link>

          <div className="navbar-links">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.hash}
                href={routeForHash(item.hash)}
                className="navbar-link"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="navbar-actions">
            <GitHubStarsButton variant="navbar" />
            {isAuthenticated ? (
              <>
                <Link href={APP_ROUTES.account} className="btn btn-secondary btn-sm navbar-cta-demo">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Account</span>
                    <span className="btn-text-clone">Account</span>
                  </span>
                </Link>
                <Link href={APP_ROUTES.dashboard} className="btn btn-primary btn-sm navbar-cta-signup">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Dashboard</span>
                    <span className="btn-text-clone">Dashboard</span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={APP_ROUTES.login}
                  onClick={() => setPendingHref(APP_ROUTES.login)}
                  aria-busy={pendingHref === APP_ROUTES.login}
                  className="btn btn-secondary btn-sm navbar-cta-demo"
                >
                  {pendingHref === APP_ROUTES.login ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading...</span>
                    </span>
                  ) : (
                    <span className="btn-text-wrapper">
                      <span className="btn-text">Log in</span>
                      <span className="btn-text-clone">Log in</span>
                    </span>
                  )}
                </Link>
                <Link
                  href={APP_ROUTES.signup}
                  onClick={() => setPendingHref(APP_ROUTES.signup)}
                  aria-busy={pendingHref === APP_ROUTES.signup}
                  className="btn btn-primary btn-sm navbar-cta-signup"
                >
                  {pendingHref === APP_ROUTES.signup ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Loading...</span>
                    </span>
                  ) : (
                    <span className="btn-text-wrapper">
                      <span className="btn-text">Sign up</span>
                      <span className="btn-text-clone">Sign up</span>
                    </span>
                  )}
                </Link>
              </>
            )}

            <button
              type="button"
              className={`navbar-menu-toggle${mobileOpen ? " is-open" : ""}`}
              id="navbarMenuToggle"
              aria-expanded={mobileOpen}
              aria-controls="mobileNav"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="navbar-menu-toggle-box" aria-hidden="true">
                <span className="navbar-menu-toggle-line" />
                <span className="navbar-menu-toggle-line" />
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile navigation */}
      <div
        className={`mobile-nav${mobileOpen ? " is-open" : ""}`}
        id="mobileNav"
        aria-hidden={!mobileOpen}
      >
        <div
          className="mobile-nav-backdrop"
          data-mobile-nav-close=""
          tabIndex={-1}
          onClick={() => setMobileOpen(false)}
        />
        <div className="mobile-nav-sheet" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="mobile-nav-scroll">
            <nav className="mobile-nav-list" id="mobileNavList" aria-label="Mobile">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.hash}
                  href={routeForHash(item.hash)}
                  className="mobile-nav-link"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              {ROUTE_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="mobile-nav-link"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <GitHubStarsButton variant="drawer" />
            </nav>
          </div>

          <div className="mobile-nav-footer">
            {isAuthenticated ? (
              <>
                <Link
                  href={APP_ROUTES.account}
                  className="btn btn-secondary btn-sm"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Account</span>
                    <span className="btn-text-clone">Account</span>
                  </span>
                </Link>
                <Link
                  href={APP_ROUTES.dashboard}
                  className="btn btn-primary btn-sm"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Dashboard</span>
                    <span className="btn-text-clone">Dashboard</span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={APP_ROUTES.login}
                  className="btn btn-secondary btn-sm"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Log in</span>
                    <span className="btn-text-clone">Log in</span>
                  </span>
                </Link>
                <Link
                  href={APP_ROUTES.signup}
                  className="btn btn-primary btn-sm"
                  data-mobile-nav-close=""
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Sign up</span>
                    <span className="btn-text-clone">Sign up</span>
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
