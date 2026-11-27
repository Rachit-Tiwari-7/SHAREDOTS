'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { APP_ROUTES } from '@/lib/routes';
import { subscribeNewsletterMutationFn } from '@/lib/api';
import styles from './footer.module.css';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const result = await subscribeNewsletterMutationFn({ email: trimmed, source: 'landing-footer' });
      setSubscribed(true);
      setStatusMsg(result?.emailNote || result?.message || 'Subscribed to Sharedots updates.');
      setEmail('');
      setTimeout(() => {
        setSubscribed(false);
        setStatusMsg(null);
      }, 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className={styles.footerSection} id="footer" aria-label="Site footer">
      <div className={styles.footerCard}>
        {/* Top Section */}
        <div className={styles.topSection}>
          <h2 className={styles.mainHeading}>
            Ready to pool compute across
            <br />
            your entire mesh?
          </h2>
          <Link href={APP_ROUTES.signup} className={styles.contactBtn}>
            Get Started
          </Link>
        </div>

        {/* Middle Section: Newsletter + Navigation Columns */}
        <div className={styles.middleGrid}>
          {/* Newsletter Column */}
          <div className={styles.newsletterCol}>
            <h3 className={styles.newsletterTitle}>Newsletter</h3>
            <p className={styles.newsletterText}>
              Get updates on Sharedots SDK releases, distributed ML engines, and Remote-Dots builds.
            </p>
            <form className={styles.newsletterForm} onSubmit={handleSubscribe}>
              <input
                type="email"
                placeholder={subscribed ? 'Thank you for subscribing!' : 'Enter your email'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.emailInput}
                required
                aria-label="Email address for newsletter"
              />
              <button type="submit" disabled={submitting} className={styles.subscribeBtn}>
                {submitting ? 'Saving...' : subscribed ? 'Subscribed' : 'Subscribe'}
              </button>
            </form>
            {statusMsg && (
              <p style={{ fontSize: 12, color: '#b9f046', marginTop: 6 }}>{statusMsg}</p>
            )}
            {errorMsg && (
              <p style={{ fontSize: 12, color: '#f87171', marginTop: 6 }}>{errorMsg}</p>
            )}
          </div>

          {/* Nav Columns */}
          <div className={styles.navCols}>
            {/* Product Column */}
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle}>Product</span>
              <ul className={styles.navLinkList}>
                <li>
                  <a href="#features" className={styles.navLink}>
                    Compute Mesh
                  </a>
                </li>
                <li>
                  <a href="#hiwSection" className={styles.navLink}>
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#platform" className={styles.navLink}>
                    Control Plane
                  </a>
                </li>
                <li>
                  <a href="#download" className={styles.navLink}>
                    Remote-Dots (.exe / .apk)
                  </a>
                </li>
              </ul>
            </div>

            {/* Platform Column */}
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle}>Developers</span>
              <ul className={styles.navLinkList}>
                <li>
                  <a href="#hiwSection" className={styles.navLink}>
                    Quickstart
                  </a>
                </li>
                <li>
                  <a href="#platform" className={styles.navLink}>
                    Python @remote SDK
                  </a>
                </li>
                <li>
                  <a href="#platform" className={styles.navLink}>
                    TypeScript SDK &amp; CLI
                  </a>
                </li>
              </ul>
            </div>

            {/* Company Column */}
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle}>Project</span>
              <ul className={styles.navLinkList}>
                <li>
                  <a href="#features" className={styles.navLink}>
                    About Sharedots
                  </a>
                </li>
                <li>
                  <Link href={APP_ROUTES.login} className={styles.navLink}>
                    Log in
                  </Link>
                </li>
                <li>
                  <Link href={APP_ROUTES.signup} className={styles.navLink}>
                    Sign up
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new CustomEvent('sharedots:open-cookie-consent'))
                    }
                    className={styles.navLink}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                      font: 'inherit',
                    }}
                  >
                    Cookie Preferences
                  </button>
                </li>
              </ul>

              {/* Social Icons */}
              <div className={styles.socialRow}>
                <a
                  href="mailto:contact@sharedots.dev"
                  className={styles.socialBtn}
                  aria-label="Email contact"
                >
                  <svg
                    className={styles.socialIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </a>
                <a
                  href="https://github.com/Rachit-Tiwari-7/SHAREDOTS"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialBtn}
                  aria-label="GitHub repository"
                >
                  <svg
                    className={styles.socialIcon}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section: Copyright */}
        <div className={styles.bottomSection}>
          <p className={styles.copyrightText}>© 2026 Sharedots. Licensed under Apache-2.0.</p>
        </div>
      </div>
    </footer>
  );
}
