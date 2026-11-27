'use client';

import React from 'react';
import { APP_ROUTES } from '@/lib/routes';

const heroHtml = `<section class="hero-section">
    <div class="hero-bg">
      <canvas id="heroCanvas" aria-hidden="true"></canvas>
      <div class="hero-tint" id="heroTint" aria-hidden="true"></div>
    </div>
    <div class="hero-main">
      <div class="hero-content">
        <div class="announce-pill counter-pill">
          <span class="pill-badge"><span class="badge-dot pulse"></span>Live Mesh</span>
          <span class="counter-text"><span class="counter-value" id="heroCounter" data-hours="12450000" data-anchor="2026-07-02T00:00:00Z" data-rate="0.58">12,450,000</span> distributed tasks orchestrated across nodes</span>
        </div>
        <h1 class="hero-headline" id="heroHeadline" data-ab-flag="homepage-hero-headline">
          Pool idle compute across every<br>machine in your mesh
        </h1>
        <p class="hero-sub">
          <span class="hero-line" style="--i:2">Sharedots turns laptops, workstations, and cloud nodes into one distributed compute cluster—execute Python, WASM, and OCI workloads from a single SDK and stream 60fps P2P desktops with Remote-Dots.</span>
        </p>
        <div class="hero-actions" id="get-started">
          <a href="${APP_ROUTES.signup}" class="btn btn-primary btn-md" data-ph-cta="hero-get-started">
            <span class="btn-text-wrapper"><span class="btn-text">Start building</span><span class="btn-text-clone">Start building</span></span>
          </a>
          <a href="#download" class="btn btn-secondary btn-md" style="margin-left:12px;">
            <span class="btn-text-wrapper"><span class="btn-text">Download Remote-Dots</span><span class="btn-text-clone">Download Remote-Dots</span></span>
          </a>
          <a href="#hiwSection" class="btn btn-secondary btn-md" style="margin-left:12px;">
            <span class="btn-text-wrapper"><span class="btn-text">See how it works</span><span class="btn-text-clone">See how it works</span></span>
          </a>
        </div>
        <a href="#hiwSection" class="hero-scroll-cue">
          <span class="hero-scroll-cue__label">Explore</span>
          <span class="hero-scroll-cue__line" aria-hidden="true"></span>
        </a>
      </div>
    </div>

    <!-- Client / Ecosystem Logo Belt -->
    <div class="logo-belt reveal">
      <div class="logo-belt-label">Powering distributed compute &amp; P2P remote mesh workflows for modern engineering teams</div>
      <div class="logo-belt-rows">
        <div class="logo-belt-track">
          <div class="logo-belt-set">
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Attention-logo.svg" alt="Attention" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Aircall-logo.svg" alt="Aircall" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Recall-logo.svg" alt="Recall" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Veed-logo.svg" alt="VEED" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Livestorm-logo.svg" alt="Livestorm" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/daily-logo.svg" alt="Daily" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Carv-logo.svg" alt="Carv" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Mojo-logo.svg" alt="Mojo" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Heygen-logo.svg" alt="HeyGen" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Klarna-logo.svg" alt="Klarna" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Sana-logo.svg" alt="Sana" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Spoke-logo.svg" alt="Spoke" loading="lazy"></div>
          </div>
          <div class="logo-belt-set" aria-hidden="true">
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Attention-logo.svg" alt="Attention" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Aircall-logo.svg" alt="Aircall" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Recall-logo.svg" alt="Recall" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Veed-logo.svg" alt="VEED" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Livestorm-logo.svg" alt="Livestorm" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/daily-logo.svg" alt="Daily" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Carv-logo.svg" alt="Carv" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Mojo-logo.svg" alt="Mojo" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Heygen-logo.svg" alt="HeyGen" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Klarna-logo.svg" alt="Klarna" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Sana-logo.svg" alt="Sana" loading="lazy"></div>
            <div class="logo-belt-item"><img src="/logos/testimonials/Clients/SVG/White/Spoke-logo.svg" alt="Spoke" loading="lazy"></div>
          </div>
        </div>
      </div>
    </div>
</section>`;

export default function HeroSection() {
  return (
    <div dangerouslySetInnerHTML={{ __html: heroHtml }} />
  );
}
