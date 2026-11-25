'use client';

import React, { useState } from 'react';
import styles from './footer.module.css';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3000);
    }
  };

  return (
    <footer className={styles.footerSection} id="footer" aria-label="Site footer">
      <div className={styles.footerCard}>
        {/* Top Section */}
        <div className={styles.topSection}>
          <h2 className={styles.mainHeading}>
            Ready to deploy autonomous
            <br />
            browser agents?
          </h2>
          <a href="#get-started" className={styles.contactBtn}>
            Get Started
          </a>
        </div>

        {/* Middle Section: Newsletter + Navigation Columns */}
        <div className={styles.middleGrid}>
          {/* Newsletter Column */}
          <div className={styles.newsletterCol}>
            <h3 className={styles.newsletterTitle}>Newsletter</h3>
            <p className={styles.newsletterText}>
              Get the latest updates on browser automation, visual agent models, and SDK releases.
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
              <button type="submit" className={styles.subscribeBtn}>
                {subscribed ? 'Subscribed' : 'Subscribe'}
              </button>
            </form>
          </div>

          {/* Nav Columns */}
          <div className={styles.navCols}>
            {/* Product Column */}
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle}>Product</span>
              <ul className={styles.navLinkList}>
                <li>
                  <a href="#features" className={styles.navLink}>
                    Live Engine
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className={styles.navLink}>
                    Visual Grounding
                  </a>
                </li>
                <li>
                  <a href="#comparison" className={styles.navLink}>
                    Benchmarks
                  </a>
                </li>
                <li>
                  <a href="#download" className={styles.navLink}>
                    Desktop &amp; Mobile (.exe / .apk)
                  </a>
                </li>
              </ul>
            </div>

            {/* Platform Column */}
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle}>Developers</span>
              <ul className={styles.navLinkList}>
                <li>
                  <a href="#how-it-works" className={styles.navLink}>
                    Quickstart
                  </a>
                </li>
                <li>
                  <a href="#features" className={styles.navLink}>
                    Python SDK
                  </a>
                </li>
                <li>
                  <a href="#features" className={styles.navLink}>
                    TypeScript SDK
                  </a>
                </li>
              </ul>
            </div>

            {/* Company Column */}
            <div className={styles.navGroup}>
              <span className={styles.navGroupTitle}>Company</span>
              <ul className={styles.navLinkList}>
                <li>
                  <a href="#features" className={styles.navLink}>
                    About SLAB
                  </a>
                </li>
                <li>
                  <a href="#security" className={styles.navLink}>
                    Security
                  </a>
                </li>
                <li>
                  <a href="#contact" className={styles.navLink}>
                    Contact
                  </a>
                </li>
              </ul>

              {/* Social Icons */}
              <div className={styles.socialRow}>
                <a
                  href="mailto:contact@slab.dev"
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
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialBtn}
                  aria-label="GitHub profile"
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
          <p className={styles.copyrightText}>© 2026 SLAB Inc. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
