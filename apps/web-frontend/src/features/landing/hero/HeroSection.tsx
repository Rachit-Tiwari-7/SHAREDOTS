"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/lib/routes";

const CLIENT_LOGOS = [
  { src: "/logos/testimonials/Clients/SVG/White/Attention-logo.svg", alt: "Attention" },
  { src: "/logos/testimonials/Clients/SVG/White/Aircall-logo.svg", alt: "Aircall" },
  { src: "/logos/testimonials/Clients/SVG/White/Recall-logo.svg", alt: "Recall" },
  { src: "/logos/testimonials/Clients/SVG/White/Veed-logo.svg", alt: "VEED" },
  { src: "/logos/testimonials/Clients/SVG/White/Livestorm-logo.svg", alt: "Livestorm" },
  { src: "/logos/testimonials/Clients/SVG/White/daily-logo.svg", alt: "Daily" },
  { src: "/logos/testimonials/Clients/SVG/White/Carv-logo.svg", alt: "Carv" },
  { src: "/logos/testimonials/Clients/SVG/White/Mojo-logo.svg", alt: "Mojo" },
  { src: "/logos/testimonials/Clients/SVG/White/Heygen-logo.svg", alt: "HeyGen" },
  { src: "/logos/testimonials/Clients/SVG/White/Klarna-logo.svg", alt: "Klarna" },
  { src: "/logos/testimonials/Clients/SVG/White/Sana-logo.svg", alt: "Sana" },
  { src: "/logos/testimonials/Clients/SVG/White/Spoke-logo.svg", alt: "Spoke" },
] as const;

export default function HeroSection() {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setRevealed(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const lineClass = revealed ? "hero-line is-in" : "hero-line";

  return (
    <section className="hero-section">
      <div className="hero-bg">
        <canvas id="heroCanvas" aria-hidden="true" />
        <div className="hero-tint" id="heroTint" aria-hidden="true" />
      </div>

      <div className="hero-main">
        <div className="hero-content">
          <div className="announce-pill counter-pill">
            <span className="pill-badge">
              <span className="badge-dot pulse" />
              Live Mesh
            </span>
            <span className="counter-text">
              <span
                className="counter-value"
                id="heroCounter"
                data-hours="12450000"
                data-anchor="2026-11-29T00:00:00Z"
                data-rate="0.58"
              >
                12,450,000
              </span>{" "}
              distributed tasks orchestrated across nodes
            </span>
          </div>

          <h1
            className="hero-headline is-split"
            id="heroHeadline"
            data-ab-flag="homepage-hero-headline"
            data-react-hero="1"
          >
            <span className={lineClass} style={{ ["--i" as string]: 0 }}>
              Pool idle compute across every
            </span>
            <span className={lineClass} style={{ ["--i" as string]: 1 }}>
              machine in your mesh
            </span>
          </h1>

          <p className="hero-sub is-split">
            <span className={lineClass} style={{ ["--i" as string]: 2 }}>
              Sharedots turns laptops, workstations, and cloud nodes into one distributed compute
              cluster—execute Python, WASM, and OCI workloads from a single SDK and stream 60fps
              P2P desktops with Remote-Dots.
            </span>
          </p>

          <div className="hero-actions" id="get-started">
            <Link href={APP_ROUTES.signup} className="btn btn-primary btn-md" data-ph-cta="hero-get-started">
              <span className="btn-text-wrapper">
                <span className="btn-text">Start building</span>
                <span className="btn-text-clone">Start building</span>
              </span>
            </Link>
            <a href="#download" className="btn btn-secondary btn-md">
              <span className="btn-text-wrapper">
                <span className="btn-text">Download Remote-Dots</span>
                <span className="btn-text-clone">Download Remote-Dots</span>
              </span>
            </a>
            <a href="#hiwSection" className="btn btn-secondary btn-md">
              <span className="btn-text-wrapper">
                <span className="btn-text">See how it works</span>
                <span className="btn-text-clone">See how it works</span>
              </span>
            </a>
          </div>

          <a href="#hiwSection" className="hero-scroll-cue">
            <span className="hero-scroll-cue__label">Explore</span>
            <span className="hero-scroll-cue__line" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Client / Ecosystem Logo Belt */}
      <div className="logo-belt reveal is-visible">
        <div className="logo-belt-label">
          Powering distributed compute &amp; P2P remote mesh workflows for modern engineering teams
        </div>
        <div className="logo-belt-rows">
          <div className="logo-belt-track">
            <div className="logo-belt-set">
              {CLIENT_LOGOS.map((logo) => (
                <div className="logo-belt-item" key={logo.alt}>
                  <img src={logo.src} alt={logo.alt} loading="lazy" />
                </div>
              ))}
            </div>
            <div className="logo-belt-set" aria-hidden="true">
              {CLIENT_LOGOS.map((logo) => (
                <div className="logo-belt-item" key={`${logo.alt}-dup`}>
                  <img src={logo.src} alt={logo.alt} loading="lazy" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
