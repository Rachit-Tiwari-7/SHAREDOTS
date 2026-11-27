"use client";

import React, { useEffect } from "react";
import "lenis/dist/lenis.css";
import "@/styles/index.css";
import SmoothScroll from "./SmoothScroll";
import Navbar from "./navbar/Navbar";
import HeroSection from "./hero/HeroSection";
import HowItWorks from "./how-it-works/HowItWorks";
import BentoGrid from "./bento/BentoGrid";
import AgentPlatformSection from "./platform/AgentPlatformSection";
import RemoteDotsAIHowItWorks from "./download/RemoteDotsAIHowItWorks";
import DownloadSection from "./download/DownloadSection";
import Footer from "./footer/Footer";

const ENGINE_SCRIPTS = [
  "/js/liquid-glass.js",
  "/js/homepage-init.js",
  "/js/homepage-below-fold.js",
  "/js/bento-detail.js",
  "/js/nav-mega-menu.js",
  "/js/nav-mobile-menu.js",
  "/js/evolution.js",
  "/js/hero-canvas.js",
];

function loadScriptSequentially(src: string, signal: { cancelled: boolean }): Promise<void> {
  return new Promise((resolve) => {
    if (signal.cancelled) {
      resolve();
      return;
    }
    document.querySelectorAll(`script[data-sharedots-engine="${src}"]`).forEach((el) => el.remove());
    const s = document.createElement("script");
    s.src = `${src}?v=sharedots-v3`;
    s.async = false;
    s.dataset.sharedotsEngine = src;
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.body.appendChild(s);
  });
}

export function SharedotsLandingPage() {
  useEffect(() => {
    document.body.classList.add("homepage-v3");
    const signal = { cancelled: false };

    const sweepVisibleSections = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 140) {
          el.classList.add("is-visible");
        }
      });
    };

    const revealObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) {
                  entry.target.classList.add("is-visible");
                  revealObserver?.unobserve(entry.target);
                }
              }
            },
            { threshold: 0.01, rootMargin: "140px 0px 140px 0px" },
          )
        : null;

    if (revealObserver) {
      document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
    }
    sweepVisibleSections();
    window.addEventListener("scroll", sweepVisibleSections, { passive: true });
    window.addEventListener("hashchange", sweepVisibleSections);
    const safetyTimer = window.setTimeout(sweepVisibleSections, 350);

    const timer = window.setTimeout(async () => {
      if (signal.cancelled) return;

      delete (window as unknown as { __heroSplitDone?: boolean }).__heroSplitDone;
      for (const src of ENGINE_SCRIPTS) {
        if (signal.cancelled) return;
        await loadScriptSequentially(src, signal);
      }
      sweepVisibleSections();
    }, 0);

    return () => {
      signal.cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(safetyTimer);
      window.removeEventListener("scroll", sweepVisibleSections);
      window.removeEventListener("hashchange", sweepVisibleSections);
      revealObserver?.disconnect();
      document.body.classList.remove("homepage-v3");
      delete (window as unknown as { __heroSplitDone?: boolean }).__heroSplitDone;
      document.querySelectorAll("script[data-sharedots-engine]").forEach((el) => el.remove());
    };
  }, []);

  return (
    <div className="homepage-v3 min-h-screen bg-black text-white">
      <SmoothScroll />
      <Navbar />
      <HeroSection />
      <HowItWorks />
      <BentoGrid />
      <AgentPlatformSection />
      <RemoteDotsAIHowItWorks />
      <DownloadSection />
      <Footer />
    </div>
  );
}
