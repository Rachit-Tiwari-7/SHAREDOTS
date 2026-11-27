"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import useAuth from "@/hooks/use-auth";
import { CircuitLogoSvg } from "@/components/logo";
import { APP_ROUTES } from "@/lib/routes";

export default function Navbar() {
  const [mounted, setMounted] = useState(false);
  const { data } = useAuth();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthenticated = mounted && Boolean(data?.data?.user);

  return (
    <header className="site-nav" data-nav-shell="">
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
            <a href="#hiwSection" className="navbar-link">
              How It Works
            </a>
            <a href="#features" className="navbar-link">
              Features
            </a>
            <a href="#platform" className="navbar-link">
              Platform
            </a>
            <a href="#download" className="navbar-link">
              Download
            </a>
            <a href="#footer" className="navbar-link">
              Contact
            </a>
          </div>

          <div className="navbar-actions">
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
                <Link href={APP_ROUTES.login} className="btn btn-secondary btn-sm navbar-cta-demo">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Log in</span>
                    <span className="btn-text-clone">Log in</span>
                  </span>
                </Link>
                <Link href={APP_ROUTES.signup} className="btn btn-primary btn-sm navbar-cta-signup">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Sign up</span>
                    <span className="btn-text-clone">Sign up</span>
                  </span>
                </Link>
              </>
            )}

            <button
              type="button"
              className="navbar-menu-toggle"
              id="navbarMenuToggle"
              aria-expanded="false"
              aria-controls="mobileNav"
              aria-label="Open menu"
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
      <div className="mobile-nav" id="mobileNav" aria-hidden="true">
        <div className="mobile-nav-backdrop" data-mobile-nav-close="" tabIndex={-1} />
        <div className="mobile-nav-sheet" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="mobile-nav-scroll">
            <nav className="mobile-nav-list" id="mobileNavList" aria-label="Mobile">
              <a href="#hiwSection" className="mobile-nav-link" data-mobile-nav-close="">
                How It Works
              </a>
              <a href="#features" className="mobile-nav-link" data-mobile-nav-close="">
                Features
              </a>
              <a href="#platform" className="mobile-nav-link" data-mobile-nav-close="">
                Platform
              </a>
              <a href="#download" className="mobile-nav-link" data-mobile-nav-close="">
                Download
              </a>
              <a href="#footer" className="mobile-nav-link" data-mobile-nav-close="">
                Contact
              </a>
            </nav>
          </div>

          <div className="mobile-nav-footer">
            {isAuthenticated ? (
              <>
                <Link href={APP_ROUTES.account} className="btn btn-secondary btn-sm" data-mobile-nav-close="">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Account</span>
                    <span className="btn-text-clone">Account</span>
                  </span>
                </Link>
                <Link href={APP_ROUTES.dashboard} className="btn btn-primary btn-sm" data-mobile-nav-close="">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Dashboard</span>
                    <span className="btn-text-clone">Dashboard</span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link href={APP_ROUTES.login} className="btn btn-secondary btn-sm" data-mobile-nav-close="">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Log in</span>
                    <span className="btn-text-clone">Log in</span>
                  </span>
                </Link>
                <Link href={APP_ROUTES.signup} className="btn btn-primary btn-sm" data-mobile-nav-close="">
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
