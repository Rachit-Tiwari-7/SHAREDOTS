"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import useAuth from "@/hooks/use-auth";

const SLAB_LOGO_PATH =
  "M42.8783 53.1389C48.1056 53.139 53.1197 55.2166 56.8177 58.9143L71.1429 75.5637H62.7972C60.6349 75.5636 58.5758 74.6324 57.1468 73.0061L45.2816 59.4934V82.0002H37.3314V59.9797L25.8949 73.0032C24.4689 74.6263 22.41 75.5598 20.2445 75.5598H11.8929L26.2279 58.9104C29.9259 55.2129 34.9401 53.135 40.1673 53.135H42.8783V53.1389ZM23.6126 25.7092C27.3105 29.407 29.388 34.4208 29.388 39.6477V42.3586C29.388 47.5855 27.3105 52.5994 23.6126 56.2971L6.96127 70.6213V62.2766L6.95834 62.2737C6.95834 60.1115 7.89247 58.0523 9.51889 56.6233L23.0326 44.759H0.52475V36.8088H22.5472L9.52182 25.3733C7.89561 23.9475 6.96136 21.889 6.96127 19.7239V11.3723L23.6126 25.7092ZM76.0843 19.717C76.0843 21.8793 75.1532 23.9385 73.5267 25.3674L60.013 37.2317H82.5247V45.1819H60.5023L73.5267 56.6165C75.1501 58.0423 76.0843 60.1015 76.0843 62.2668V70.6184L59.4339 56.2844C55.7359 52.5866 53.6576 47.573 53.6576 42.3459V39.635C53.6576 34.408 55.7359 29.3943 59.4339 25.6965L76.0843 11.3723V19.717ZM45.7083 22.0139L57.1439 8.99048C58.5698 7.36731 60.6288 6.43385 62.7943 6.43384H71.1458L56.8119 23.0833C53.1138 26.781 48.0989 28.8586 42.8714 28.8586H40.1605L40.1576 28.8616C34.9303 28.8615 29.9161 26.7839 26.2181 23.0862L11.8929 6.43677H20.2386C22.401 6.43682 24.46 7.37096 25.889 8.99731L37.7572 22.5061V0.000244141H45.7083V22.0139Z";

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
          <Link href="/" className="navbar-logo" aria-label="SLAB">
            <svg
              className="navbar-logo-wordmark"
              viewBox="0 0 220 82"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              style={{ height: "32px", width: "auto" }}
            >
              <path d={SLAB_LOGO_PATH} fill="white" />
              <text
                x="100"
                y="55"
                fontFamily="'Times New Roman', Times, serif"
                fontSize="36"
                fontWeight="800"
                fill="white"
                letterSpacing="1.5"
              >
                SLAB
              </text>
            </svg>
            <svg
              className="navbar-logo-symbol"
              viewBox="0 0 82 82"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              style={{ height: "32px", width: "32px" }}
            >
              <path d={SLAB_LOGO_PATH} fill="white" />
            </svg>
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
            <a href="#footer" className="navbar-link">
              Contact
            </a>
          </div>

          <div className="navbar-actions">
            {isAuthenticated ? (
              <>
                <Link href="/home" className="btn btn-secondary btn-sm navbar-cta-demo">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Account</span>
                    <span className="btn-text-clone">Account</span>
                  </span>
                </Link>
                <Link href="/dashboard" className="btn btn-primary btn-sm navbar-cta-signup">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Dashboard</span>
                    <span className="btn-text-clone">Dashboard</span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <a href="#demo" className="btn btn-secondary btn-sm navbar-cta-demo">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Request a demo</span>
                    <span className="btn-text-clone">Request a demo</span>
                  </span>
                </a>
                <Link href="/signup" className="btn btn-primary btn-sm navbar-cta-signup">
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
              <a href="#footer" className="mobile-nav-link" data-mobile-nav-close="">
                Contact
              </a>
            </nav>
          </div>

          <div className="mobile-nav-footer">
            {isAuthenticated ? (
              <>
                <Link href="/home" className="btn btn-secondary btn-sm" data-mobile-nav-close="">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Account</span>
                    <span className="btn-text-clone">Account</span>
                  </span>
                </Link>
                <Link href="/dashboard" className="btn btn-primary btn-sm" data-mobile-nav-close="">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Dashboard</span>
                    <span className="btn-text-clone">Dashboard</span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <a href="#demo" className="btn btn-secondary btn-sm" data-mobile-nav-close="">
                  <span className="btn-text-wrapper">
                    <span className="btn-text">Request a demo</span>
                    <span className="btn-text-clone">Request a demo</span>
                  </span>
                </a>
                <Link href="/signup" className="btn btn-primary btn-sm" data-mobile-nav-close="">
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
