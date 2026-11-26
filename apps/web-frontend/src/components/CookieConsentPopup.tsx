'use client';

import React, { useEffect, useState } from 'react';

export interface CookieConsentState {
  version: number;
  necessary: true;
  functional: boolean;
  performance: boolean;
  analytics: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'sharedots.cookieConsent.v1';
const COOKIE_NAME = 'sharedots_consent';

type CategoryKey = 'necessary' | 'functional' | 'performance' | 'analytics';

interface CategoryConfig {
  key: CategoryKey;
  title: string;
  description: string;
  alwaysActive?: boolean;
}

const CATEGORIES: CategoryConfig[] = [
  {
    key: 'necessary',
    title: 'Strictly Necessary Cookies',
    description:
      'Required for authentication sessions, 2FA verification, CSRF protection, and saving mesh room state.',
    alwaysActive: true,
  },
  {
    key: 'functional',
    title: 'Functional Cookies',
    description:
      'Remembers your dashboard view filters, selected mesh rooms, and coordinator connection preferences.',
  },
  {
    key: 'performance',
    title: 'Performance Cookies',
    description:
      'Monitors UI responsiveness, WebSocket reconnect stability, and Task Manager telemetry graph updates.',
  },
  {
    key: 'analytics',
    title: 'Product Insights, Telemetry & Feature Measurement',
    description:
      'Measures aggregate product usage and feature reliability to improve Sharedots SDKs, TUI, and Remote-Dots builds.',
  },
];

function readSavedConsent(): CookieConsentState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.functional !== 'boolean') return null;
    return {
      version: 1,
      necessary: true,
      functional: Boolean(parsed.functional),
      performance: Boolean(parsed.performance),
      analytics: Boolean(parsed.analytics),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function persistConsent(state: CookieConsentState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const compact = `f=${state.functional ? 1 : 0}&p=${state.performance ? 1 : 0}&a=${state.analytics ? 1 : 0}`;
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(compact)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    // Ignore storage quota or private browsing write failures cleanly.
  }
}

export function CookieConsentPopup() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [functional, setFunctional] = useState(false);
  const [performance, setPerformance] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  const [expandedKey, setExpandedKey] = useState<CategoryKey | null>(null);

  useEffect(() => {
    setMounted(true);
    const saved = readSavedConsent();
    let timer: number | undefined;
    if (saved) {
      setFunctional(saved.functional);
      setPerformance(saved.performance);
      setAnalytics(saved.analytics);
    } else {
      timer = window.setTimeout(() => setOpen(true), 400);
    }

    const handleOpen = () => {
      const latest = readSavedConsent();
      if (latest) {
        setFunctional(latest.functional);
        setPerformance(latest.performance);
        setAnalytics(latest.analytics);
      }
      setOpen(true);
    };

    window.addEventListener('sharedots:open-cookie-consent', handleOpen);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('sharedots:open-cookie-consent', handleOpen);
    };
  }, []);

  if (!mounted || !open) return null;

  const commitChoices = (next: {
    functional: boolean;
    performance: boolean;
    analytics: boolean;
  }) => {
    const payload: CookieConsentState = {
      version: 1,
      necessary: true,
      functional: next.functional,
      performance: next.performance,
      analytics: next.analytics,
      updatedAt: new Date().toISOString(),
    };
    setFunctional(next.functional);
    setPerformance(next.performance);
    setAnalytics(next.analytics);
    persistConsent(payload);
    setOpen(false);
  };

  const getToggleValue = (key: CategoryKey): boolean => {
    if (key === 'necessary') return true;
    if (key === 'functional') return functional;
    if (key === 'performance') return performance;
    return analytics;
  };

  const toggleCategory = (key: CategoryKey) => {
    if (key === 'functional') setFunctional((v) => !v);
    if (key === 'performance') setPerformance((v) => !v);
    if (key === 'analytics') setAnalytics((v) => !v);
  };

  return (
    <aside
      aria-label="Privacy and cookie preferences"
      style={{
        position: 'fixed',
        left: 20,
        bottom: 20,
        zIndex: 90,
        width: 'min(372px, calc(100vw - 24px))',
        maxHeight: 'calc(100vh - 32px)',
        pointerEvents: 'auto',
      }}
    >
      {/* Signature midnight-navy rounded corner accent */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -12,
          left: -12,
          width: 170,
          height: 170,
          borderRadius: 28,
          backgroundColor: '#111338',
          zIndex: 0,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          backgroundColor: '#ffffff',
          borderRadius: 18,
          border: '1px solid #e6e8f0',
          boxShadow: '0 20px 50px rgba(10, 12, 36, 0.16), 0 4px 12px rgba(10, 12, 36, 0.06)',
          padding: '24px 22px 20px',
          maxHeight: 'calc(100vh - 32px)',
          overflowY: 'auto',
          fontFamily: 'var(--font-dm-sans), -apple-system, BlinkMacSystemFont, sans-serif',
          color: '#111338',
        }}
      >
        <h2
          style={{
            margin: '0 0 8px',
            fontSize: 17,
            fontWeight: 700,
            lineHeight: 1.3,
            color: '#111338',
            letterSpacing: '-0.015em',
          }}
        >
          About Your Privacy
        </h2>

        <p
          style={{
            margin: '0 0 14px',
            fontSize: 12,
            lineHeight: 1.55,
            color: '#464a66',
          }}
        >
          We process your data to operate the Sharedots control plane, remember workspace preferences,
          and measure performance and reliability. You may exercise your right to consent or reject
          optional categories below at any time.
        </p>

        <button
          type="button"
          onClick={() =>
            commitChoices({ functional: true, performance: true, analytics: true })
          }
          style={{
            backgroundColor: '#111338',
            color: '#ffffff',
            border: 'none',
            borderRadius: 9999,
            padding: '9px 18px',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          Allow all
        </button>

        <h3
          style={{
            margin: '18px 0 10px',
            fontSize: 13.5,
            fontWeight: 700,
            color: '#111338',
            letterSpacing: '-0.01em',
          }}
        >
          Manage Consent Preferences
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {CATEGORIES.map((cat) => {
            const isExpanded = expandedKey === cat.key;
            const enabled = getToggleValue(cat.key);
            const isLastHighlighted = cat.key === 'analytics';

            return (
              <div
                key={cat.key}
                style={{
                  backgroundColor: isLastHighlighted ? '#ffffff' : '#f8f9fc',
                  border: isLastHighlighted
                    ? '1px solid #d5d9e8'
                    : '1px solid #eef0f6',
                  borderRadius: 9,
                  padding: '9px 12px',
                  transition: 'border-color 150ms ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedKey((cur) => (cur === cat.key ? null : cat.key))
                    }
                    aria-expanded={isExpanded}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      margin: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: '#111338',
                      fontSize: 12.5,
                      fontWeight: 500,
                      lineHeight: 1.35,
                      flex: 1,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-block',
                        width: 12,
                        fontSize: 15,
                        fontWeight: 500,
                        lineHeight: 1,
                        color: '#2f3454',
                        flexShrink: 0,
                      }}
                    >
                      {isExpanded ? '−' : '+'}
                    </span>
                    <span>{cat.title}</span>
                  </button>

                  {cat.alwaysActive ? (
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 500,
                        color: '#737794',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      Always Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${cat.title}`}
                      onClick={() => toggleCategory(cat.key)}
                      style={{
                        position: 'relative',
                        width: 38,
                        height: 20,
                        borderRadius: 9999,
                        border: enabled
                          ? '1.5px solid #111338'
                          : '1.5px solid #cfd4e4',
                        backgroundColor: enabled ? '#111338' : '#e3e6f0',
                        cursor: 'pointer',
                        padding: 0,
                        flexShrink: 0,
                        transition: 'background-color 160ms ease, border-color 160ms ease',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: 1.5,
                          left: enabled ? 19 : 2,
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          backgroundColor: enabled ? '#ffffff' : '#111338',
                          transition: 'left 160ms ease, background-color 160ms ease',
                        }}
                      />
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <p
                    style={{
                      margin: '8px 0 2px 21px',
                      fontSize: 11.5,
                      lineHeight: 1.45,
                      color: '#5a5e7a',
                    }}
                  >
                    {cat.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 16,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() =>
              commitChoices({ functional: false, performance: false, analytics: false })
            }
            style={{
              backgroundColor: '#111338',
              color: '#ffffff',
              border: 'none',
              borderRadius: 9999,
              padding: '9px 16px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            Reject all
          </button>

          <button
            type="button"
            onClick={() =>
              commitChoices({ functional, performance, analytics })
            }
            style={{
              backgroundColor: '#111338',
              color: '#ffffff',
              border: 'none',
              borderRadius: 9999,
              padding: '9px 16px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            Submit My Choices
          </button>
        </div>
      </div>
    </aside>
  );
}
