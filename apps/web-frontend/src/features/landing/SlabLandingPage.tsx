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
    const s = document.createElement("script");
    // Cache-bust query isn't needed for HTTP cache, use dataset marker so SPA re-navigation re-executes cleanly
    s.src = `${src}?v=${Date.now()}`;
    s.async = false;
    s.dataset.slabEngine = src;
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.body.appendChild(s);
  });
}

export function SlabLandingPage() {
  useEffect(() => {
    document.body.classList.add("homepage-v3");
    const signal = { cancelled: false };

    (async () => {
      // Wait a microtask/frame so React hydration settles cleanly before DOM scripts animate nodes
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      if (signal.cancelled) return;

      delete (window as unknown as { __heroSplitDone?: boolean }).__heroSplitDone;
      for (const src of ENGINE_SCRIPTS) {
        await loadScriptSequentially(src, signal);
        if (signal.cancelled) return;
      }
    })();

    return () => {
      signal.cancelled = true;
      document.body.classList.remove("homepage-v3");
      delete (window as unknown as { __heroSplitDone?: boolean }).__heroSplitDone;
      document.querySelectorAll("script[data-slab-engine]").forEach((el) => el.remove());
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
      <Footer />
    </div>
  );
}
