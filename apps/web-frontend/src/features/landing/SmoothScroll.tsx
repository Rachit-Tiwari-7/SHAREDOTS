'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.8,
      infinite: false,
    });

    // Make lenis globally accessible for mega menu / modals / interactive widgets
    (window as unknown as { lenis?: Lenis }).lenis = lenis;

    const scrollToHash = (hash: string, instant = false) => {
      if (!hash || hash.length <= 1) return false;
      const element = document.querySelector(hash);
      if (!element) return false;
      lenis.scrollTo(element as HTMLElement, {
        offset: -80,
        duration: instant ? 0 : 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      return true;
    };

    // Handle initial hash arrival (e.g., navigating from /how-it-works -> /#platform)
    let hashTimer = 0;
    if (window.location.hash) {
      const initialHash = window.location.hash;
      hashTimer = window.setTimeout(() => {
        scrollToHash(initialHash, false);
      }, 90);
    }

    // Handle same-page anchor clicks (#section or /#section while already on /)
    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;

      const href = target.getAttribute('href');
      if (!href) return;

      let hash = '';
      if (href.startsWith('#') && href.length > 1) {
        hash = href;
      } else if (href.startsWith('/#') && window.location.pathname === '/') {
        hash = href.slice(1);
      }

      if (hash && scrollToHash(hash)) {
        e.preventDefault();
        if (window.location.hash !== hash) {
          window.history.pushState(null, '', hash);
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);

    return () => {
      window.clearTimeout(hashTimer);
      document.removeEventListener('click', handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      delete (window as unknown as { lenis?: Lenis }).lenis;
    };
  }, []);

  return null;
}

