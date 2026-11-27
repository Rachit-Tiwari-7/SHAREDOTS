"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextPlugin } from "gsap/TextPlugin";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { CircuitLogoSvg } from "@/components/logo";
import { MONO_FONT } from "../download/RemoteDotsAIHowItWorks";

gsap.registerPlugin(ScrollTrigger, TextPlugin);

const SCENE_BASE =
  "absolute inset-0 flex items-center justify-center opacity-0 pointer-events-none px-4";

export default function CinematicScrollExplainer() {
  const trackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const autoplayRafRef = useRef<number | null>(null);
  const [autoplaying, setAutoplaying] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  // Sync Lenis + GSAP ScrollTrigger + progress bar (never kills GSAP contexts prematurely)
  useEffect(() => {
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 2,
    });
    lenisRef.current = lenis;

    const onScroll = () => {
      ScrollTrigger.update();
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      setProgressPct(
        Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)),
      );
    };

    lenis.on("scroll", onScroll);

    const tickHandler = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickHandler);
    gsap.ticker.lagSmoothing(0);

    // Hide main navbar slightly while scrubbed past hero top
    const nav = document.querySelector<HTMLElement>("header.site-nav .navbar");
    let hidden = false;
    const toggleNav = () => {
      if (!nav) return;
      if (window.scrollY > 80 && !hidden) {
        nav.style.transform = "translateY(-140%)";
        nav.style.transition = "transform 0.35s ease";
        hidden = true;
      } else if (window.scrollY <= 80 && hidden) {
        nav.style.transform = "";
        hidden = false;
      }
    };
    window.addEventListener("scroll", toggleNav, { passive: true });

    return () => {
      if (autoplayRafRef.current) cancelAnimationFrame(autoplayRafRef.current);
      window.removeEventListener("scroll", toggleNav);
      if (nav) {
        nav.style.transform = "";
        nav.style.transition = "";
      }
      lenis.destroy();
      lenisRef.current = null;
      gsap.ticker.remove(tickHandler);
      html.style.scrollBehavior = prevBehavior;
    };
  }, []);

  // Auto-play smooth scroll toggle (Tab key or floating Play button)
  useEffect(() => {
    if (!autoplaying) {
      if (autoplayRafRef.current) cancelAnimationFrame(autoplayRafRef.current);
      autoplayRafRef.current = null;
      return;
    }

    const startScroll = window.scrollY;
    const totalHeight = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const remainingRatio = Math.max(0.05, 1 - startScroll / totalHeight);
    const duration = 90_000 * remainingRatio;
    const startTime = performance.now();

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const targetY = startScroll + (totalHeight - startScroll) * t;
      lenisRef.current?.scrollTo(targetY, { immediate: true });
      if (t < 1) {
        autoplayRafRef.current = requestAnimationFrame(tick);
      } else {
        setAutoplaying(false);
        autoplayRafRef.current = null;
      }
    };

    autoplayRafRef.current = requestAnimationFrame(tick);

    const stopOnInput = () => setAutoplaying(false);
    window.addEventListener("wheel", stopOnInput, { passive: true });
    window.addEventListener("touchstart", stopOnInput, { passive: true });

    return () => {
      if (autoplayRafRef.current) cancelAnimationFrame(autoplayRafRef.current);
      window.removeEventListener("wheel", stopOnInput);
      window.removeEventListener("touchstart", stopOnInput);
    };
  }, [autoplaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.preventDefault();
        setAutoplaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // GSAP ScrollTrigger scrubbed across sticky CSS track (zero DOM pin-spacer reparenting)
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.3,
        },
      });

      const scene = (sel: string) => ({
        in: () => tl.to(sel, { opacity: 1, duration: 0.3 }),
        out: () => tl.to(sel, { opacity: 0, duration: 0.3 }),
        hold: (d = 0.4) => tl.to(sel, { opacity: 1, duration: d }),
      });

      // Scene 1 starts visible at y=0, holds briefly, then fades out into Scene 2
      const s1 = scene(".s1");
      s1.hold(0.45);
      s1.out();

      // Scene 2
      const s2 = scene(".s2");
      s2.in();
      tl.from(".s2-w", { opacity: 0, y: 8, stagger: 0.12, duration: 0.15 });
      s2.hold();
      s2.out();

      // Scene 3
      const s3 = scene(".s3");
      s3.in();
      tl.from(".s3-main", { opacity: 0, duration: 0.2 }).from(".s3-hit", {
        scale: 1.3,
        opacity: 0,
        duration: 0.25,
        ease: "power2.out",
      });
      s3.hold(0.5);
      s3.out();

      // Scene 4
      const s4 = scene(".s4");
      s4.in();
      tl.from(".s4-phone", { y: 60, opacity: 0, duration: 0.5, ease: "power3.out" })
        .from(".s4-wave-bar", {
          scaleY: 0,
          transformOrigin: "bottom center",
          stagger: 0.02,
          duration: 0.08,
        })
        .from(".s4-or", { opacity: 0, duration: 0.2 })
        .from(".s4-input", { opacity: 0, y: 10, duration: 0.3 })
        .to(".s4-typed", {
          text: { value: "export slides as PDF" },
          duration: 0.8,
          ease: "none",
        });
      tl.from(".s4-label", { opacity: 0, duration: 0.2 }).from(".s4-sub", {
        opacity: 0,
        duration: 0.2,
      });
      s4.hold(0.3);
      s4.out();

      // Scene 5
      const s5 = scene(".s5");
      s5.in();
      tl.to(".s5-cmd1", { opacity: 1, duration: 0 })
        .to(".s5-text1", {
          text: {
            value: "\u201CMy server keeps crashing \u2014 check the logs and fix it.\u201D",
          },
          duration: 2.5,
          ease: "none",
        })
        .to({}, { duration: 0.6 })
        .to(".s5-cmd1", { opacity: 0, duration: 0.1 });
      tl.to(".s5-cmd2", { opacity: 1, duration: 0 })
        .to(".s5-text2", {
          text: {
            value:
              "\u201COpen my presentation, export it as PDF, and email it to the team.\u201D",
          },
          duration: 2.5,
          ease: "none",
        })
        .to({}, { duration: 0.6 })
        .to(".s5-cmd2", { opacity: 0, duration: 0.1 });
      tl.to(".s5-cmd3", { opacity: 1, duration: 0 }).to(".s5-text3", {
        text: {
          value:
            "\u201CCompress my project folder and upload it to Google Drive.\u201D",
        },
        duration: 2.5,
        ease: "none",
      });
      s5.hold(1.2);
      s5.out();

      // Scene 6
      const s6 = scene(".s6");
      s6.in();
      tl.from(".s6-icon", { scale: 0, duration: 0.4, ease: "power2.out" })
        .from(".s6-ring", { scale: 0.5, opacity: 0, duration: 0.5 })
        .from(".s6-text", { opacity: 0, y: 10, duration: 0.3 });
      s6.hold(0.3);
      s6.out();

      // Scene 7
      const s7 = scene(".s7");
      s7.in();
      tl.to(".s7-l1", {
        text: { value: "Reading your screen (OmniParser V2)..." },
        duration: 0.4,
        ease: "none",
      })
        .to(".s7-l2", {
          text: { value: "Planning the steps..." },
          duration: 0.4,
          ease: "none",
        })
        .to(".s7-l3", {
          text: { value: "Executing actions on your computer..." },
          duration: 0.5,
          ease: "none",
        })
        .to(".s7-l4", {
          text: { value: "All done. Everything looks good." },
          duration: 0.4,
          ease: "none",
        });
      s7.hold(0.8);
      s7.out();

      // Scene 8
      const s8 = scene(".s8");
      s8.in();
      tl.from(".s8-done", {
        scale: 0.6,
        opacity: 0,
        duration: 0.3,
        ease: "power2.out",
      }).from(".s8-time", { opacity: 0, y: 10, duration: 0.3 });
      s8.hold(0.6);
      s8.out();

      // Scene 9
      const s9 = scene(".s9");
      s9.in();
      tl.from(".s9-text", { opacity: 0, duration: 0.3 });
      s9.hold(0.3);
      s9.out();

      // Scene 10
      const s10 = scene(".s10");
      s10.in();
      tl.from(".s10-cell", {
        scale: 0,
        opacity: 0,
        stagger: { amount: 0.5, from: "center" },
        duration: 0.1,
      })
        .from(".s10-label", { opacity: 0, duration: 0.15 })
        .to(".s10-qr", { opacity: 0, scale: 0.8, duration: 0.3, delay: 0.3 })
        .to(".s10-label", { opacity: 0, duration: 0.15 }, "<")
        .from(".s10-lock", {
          scale: 0,
          opacity: 0,
          duration: 0.3,
          ease: "power2.out",
        })
        .from(".s10-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s10-sub", { opacity: 0, duration: 0.2 });
      s10.hold(0.6);
      s10.out();

      // Scene Replica
      const sReplica = scene(".s-replica");
      sReplica.in();
      tl.from(".s-replica-phone", {
        y: 50,
        opacity: 0,
        duration: 0.4,
        ease: "power3.out",
      })
        .from(".s-replica-screen", { opacity: 0, duration: 0.3 })
        .from(".s-replica-line", {
          scaleX: 0,
          transformOrigin: "left center",
          stagger: 0.1,
          duration: 0.15,
        })
        .from(".s-replica-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s-replica-sub", { opacity: 0, duration: 0.2 });
      sReplica.hold(0.4);
      sReplica.out();

      // Scene 11
      const s11 = scene(".s11");
      s11.in();
      tl.from(".s11-icon", {
        scale: 0.8,
        opacity: 0,
        duration: 0.3,
        ease: "power2.out",
      })
        .from(".s11-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s11-sub", { opacity: 0, duration: 0.2 });
      s11.hold(0.3);
      s11.out();

      // Scene 12
      const s12 = scene(".s12");
      s12.in();
      tl.from(".s12-title", { opacity: 0, duration: 0.2 }).from(".s12-line", {
        opacity: 0,
        x: -15,
        stagger: 0.15,
        duration: 0.2,
      });
      s12.hold(1.0);
      s12.out();

      // Models
      const sModels = scene(".s-models");
      sModels.in();
      tl.from(".s-models-name", {
        opacity: 0,
        y: 12,
        stagger: 0.12,
        duration: 0.2,
      })
        .from(".s-models-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s-models-sub", { opacity: 0, duration: 0.2 });
      sModels.hold(0.7);
      sModels.out();

      // Subscriptions
      const sSub = scene(".s-sub");
      sSub.in();
      tl.from(".s-sub-badge", {
        scale: 0,
        opacity: 0,
        stagger: 0.15,
        duration: 0.2,
        ease: "back.out(2)",
      })
        .from(".s-sub-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s-sub-detail", {
          opacity: 0,
          y: 8,
          stagger: 0.12,
          duration: 0.2,
        })
        .from(".s-sub-note", { opacity: 0, duration: 0.2 });
      sSub.hold(0.9);
      sSub.out();

      // Skills
      const sSkills = scene(".s-skills");
      sSkills.in();
      tl.from(".s-skills-file", { y: 20, opacity: 0, duration: 0.3 })
        .to(".s-skills-typed", {
          text: {
            value:
              'name: deploy-preview\ntype: workflow\ntrigger: "deploy this"',
          },
          duration: 0.6,
          ease: "none",
        })
        .from(".s-skills-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s-skills-sub", { opacity: 0, duration: 0.2 });
      sSkills.hold(0.4);
      sSkills.out();

      // Custom instructions
      const sInstruct = scene(".s-instruct");
      sInstruct.in();
      tl.from(".s-instruct-card", { y: 20, opacity: 0, duration: 0.3 })
        .to(".s-instruct-typed", {
          text: {
            value:
              "Always prefer CLI over GUI.\nAsk before deleting anything.",
          },
          duration: 0.6,
          ease: "none",
        })
        .from(".s-instruct-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s-instruct-sub", { opacity: 0, duration: 0.2 });
      sInstruct.hold(0.4);
      sInstruct.out();

      // Scene 13
      const s13 = scene(".s13");
      s13.in();
      tl.from(".s13-main", { opacity: 0, duration: 0.2 }).from(".s13-warn", {
        scale: 1.15,
        opacity: 0,
        duration: 0.3,
        ease: "power2.out",
      });
      s13.hold(0.4);
      s13.out();

      // Scene 14
      const s14 = scene(".s14");
      s14.in();
      tl.from(".s14-card", {
        y: 40,
        opacity: 0,
        duration: 0.4,
        ease: "power3.out",
      })
        .to(".s14-cmd", {
          text: { value: "rm -rf ./build/*" },
          duration: 0.5,
          ease: "none",
        })
        .from(".s14-btn", {
          opacity: 0,
          y: 8,
          stagger: 0.1,
          duration: 0.2,
        });
      s14.hold(0.4);
      s14.out();

      // Security details
      const sSecure = scene(".s-secure");
      sSecure.in();
      tl.from(".s-secure-item", {
        opacity: 0,
        x: -20,
        stagger: 0.2,
        duration: 0.25,
      });
      sSecure.hold(1.0);
      sSecure.out();

      // Device management
      const sDevices = scene(".s-devices");
      sDevices.in();
      tl.from(".s-devices-card", {
        y: 30,
        opacity: 0,
        duration: 0.3,
        ease: "power3.out",
      })
        .from(".s-devices-dot", {
          scale: 0,
          duration: 0.15,
          ease: "back.out(3)",
        })
        .from(".s-devices-info", {
          opacity: 0,
          x: -10,
          stagger: 0.1,
          duration: 0.15,
        })
        .from(".s-devices-alert", {
          y: 15,
          opacity: 0,
          duration: 0.25,
          ease: "power2.out",
        })
        .from(".s-devices-text", { opacity: 0, y: 10, duration: 0.3 })
        .from(".s-devices-sub", { opacity: 0, duration: 0.2 });
      sDevices.hold(0.8);
      sDevices.out();

      // Away Mode - Problem
      const sAway = scene(".s-away");
      sAway.in();
      tl.from(".s-away-problem", { opacity: 0, duration: 0.3 })
        .to(".s-away-typed", {
          text: { value: "But what about when you walk away?" },
          duration: 0.8,
          ease: "none",
        })
        .from(".s-away-warn", { opacity: 0, scale: 0.8, duration: 0.2 });
      sAway.hold(0.3);
      sAway.out();

      // Away Mode - Lock engages
      const sAwayLock = scene(".s-away-lock");
      sAwayLock.in();
      tl.from(".s-away-laptop", { opacity: 0, y: 20, duration: 0.3 })
        .to(".s-away-screen", {
          backgroundColor: "rgba(0,0,0,0.95)",
          duration: 0.3,
        })
        .from(".s-away-pin", { opacity: 0, scale: 0.9, duration: 0.2 })
        .from(".s-away-lock-icon", {
          opacity: 0,
          scale: 0,
          duration: 0.2,
          ease: "back.out(2)",
        });
      sAwayLock.hold(0.3);
      sAwayLock.out();

      // Away Mode - Split view
      const sAwaySplit = scene(".s-away-split");
      sAwaySplit.in();
      tl.from(".s-away-left", { opacity: 0, x: -30, duration: 0.3 })
        .from(".s-away-right", { opacity: 0, x: 30, duration: 0.3 }, "<0.1")
        .from(".s-away-caption", { opacity: 0, y: 10, duration: 0.2 });
      sAwaySplit.hold(0.4);
      tl.from(".s-away-feat", {
        opacity: 0,
        x: -20,
        stagger: 0.15,
        duration: 0.2,
      });
      sAwaySplit.hold(0.7);
      sAwaySplit.out();

      // Scene 15
      const s15 = scene(".s15");
      s15.in();
      tl.from(".s15-title", { opacity: 0, duration: 0.2 }).from(
        ".s15-platform",
        { opacity: 0, y: 10, stagger: 0.08, duration: 0.15 },
      );
      s15.hold(0.8);
      s15.out();

      // Scene 16
      const s16 = scene(".s16");
      s16.in();
      tl.from(".s16-word", {
        opacity: 0,
        scale: 0.85,
        stagger: 0.25,
        duration: 0.2,
        ease: "power2.out",
      }).from(".s16-sub", { opacity: 0, duration: 0.2 });
      s16.hold(0.4);
      s16.out();

      // Scene 17 (Final Logo Reveal)
      const s17 = scene(".s17");
      s17.in();
      tl.from(".s17-mark", {
        scale: 0,
        opacity: 0,
        duration: 0.4,
        ease: "power2.out",
      })
        .to(".s17-name", {
          text: { value: "RemoteDots AI" },
          duration: 0.8,
          ease: "none",
        })
        .from(".s17-tagline", { opacity: 0, y: 10, duration: 0.3 });
      s17.hold(1);
    }, track);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  return (
    <div
      style={{ fontFamily: "'Times New Roman', Times, serif" }}
      className="relative bg-black text-white"
    >
      {/* Top hairline progress track */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-white/[0.08]"
      >
        <div
          className="h-full bg-[#CF9FFF] transition-[width] duration-75"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div
        ref={trackRef}
        className="relative w-full"
        style={{ height: "calc(116 * 100vh)" }}
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-black">
        {/* Scroll cue visible right at top */}
        <div
          className="pointer-events-none fixed bottom-20 inset-x-0 z-30 flex justify-center transition-opacity duration-300"
          style={{ opacity: progressPct < 2 ? 1 : 0 }}
        >
          <span
            className="text-xs uppercase tracking-[0.14em] text-[#CF9FFF]/90 animate-pulse"
            style={{ fontFamily: MONO_FONT }}
          >
            Scroll down to animate &darr;
          </span>
        </div>

        {/* 1 (visible immediately at top before scrolling) */}
        <div className="s1 absolute inset-0 flex items-center justify-center opacity-100 pointer-events-none px-4">
          <p className="px-6 text-center text-2xl font-medium tracking-tight text-white sm:text-4xl">
            {["Your", "phone", "is", "in", "your", "pocket."].map((w) => (
              <span key={w} className="s1-w inline-block mr-[0.3em]">
                {w}
              </span>
            ))}
          </p>
        </div>

        {/* 2 */}
        <div className={`s2 ${SCENE_BASE}`}>
          <p className="px-6 text-center text-2xl font-medium tracking-tight text-white sm:text-4xl">
            {["Your", "computer", "is", "at", "home."].map((w) => (
              <span key={w} className="s2-w inline-block mr-[0.3em]">
                {w}
              </span>
            ))}
          </p>
        </div>

        {/* 3 */}
        <div className={`s3 ${SCENE_BASE}`}>
          <p className="px-6 text-center text-3xl font-medium tracking-tight sm:text-5xl lg:text-6xl">
            <span className="s3-main text-white">You need something </span>
            <span className="s3-hit inline-block text-[#CF9FFF]">done.</span>
          </p>
        </div>

        {/* 4 */}
        <div className={`s4 ${SCENE_BASE} flex-col gap-6`}>
          <div className="s4-phone relative flex h-[250px] w-[135px] flex-col items-center justify-center rounded-[26px] border border-[#CF9FFF]/35 bg-[#09090d] sm:h-[310px] sm:w-[165px]">
            <div className="mb-6 h-1 w-10 rounded-full bg-white/15" />
            <div className="flex items-end gap-[3px]">
              {[18, 32, 48, 36, 54, 42, 26, 48, 32, 22, 42, 52, 38].map(
                (h, i) => (
                  <div
                    key={i}
                    className="s4-wave-bar w-[3px] rounded-full bg-[#CF9FFF]/80"
                    style={{ height: `${h}px` }}
                  />
                ),
              )}
            </div>
            <p
              className="s4-or my-3 text-[10px] uppercase tracking-widest text-white/50"
              style={{ fontFamily: MONO_FONT }}
            >
              or
            </p>
            <div className="s4-input mx-3 flex w-[calc(100%-1.5rem)] items-center rounded-lg border border-white/15 bg-black/50 px-2.5 py-2">
              <span
                className="s4-typed text-[10px] text-white/85 sm:text-xs"
                style={{ fontFamily: MONO_FONT }}
              />
            </div>
            <div className="mt-4 h-0.5 w-8 rounded-full bg-white/15" />
          </div>
          <p className="s4-label text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Speak or type. It understands both.
          </p>
          <p className="s4-sub text-center text-base text-white/60 sm:text-lg">
            The AI sees your screen, plans the steps, and executes them.
          </p>
        </div>

        {/* 5 */}
        <div className={`s5 ${SCENE_BASE}`}>
          <div
            className="relative max-w-2xl px-6 text-center text-lg sm:text-2xl lg:text-3xl"
            style={{ fontFamily: MONO_FONT }}
          >
            <div className="s5-cmd1 absolute inset-0 flex items-center justify-center text-[#CF9FFF] opacity-0">
              <span className="s5-text1" />
            </div>
            <div className="s5-cmd2 absolute inset-0 flex items-center justify-center px-6 text-cyan-300 opacity-0">
              <span className="s5-text2" />
            </div>
            <div className="s5-cmd3 absolute inset-0 flex items-center justify-center px-6 text-emerald-400 opacity-0">
              <span className="s5-text3" />
            </div>
            <p className="invisible">
              &quot;Open my presentation, export it as PDF, and email it to the team.&quot;
            </p>
          </div>
        </div>

        {/* 6 */}
        <div className={`s6 ${SCENE_BASE} flex-col gap-6`}>
          <div className="relative flex items-center justify-center">
            <div className="s6-ring absolute h-32 w-32 rounded-full border border-[#CF9FFF]/25 sm:h-40 sm:w-40" />
            <div className="s6-icon flex h-20 w-20 items-center justify-center rounded-3xl border border-[#CF9FFF]/50 bg-[#09090d] sm:h-24 sm:w-24">
              <svg
                viewBox="0 0 24 24"
                className="h-9 w-9 text-[#CF9FFF] sm:h-11 sm:w-11"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.25}
              >
                <path d="M9 3v2m6-2v2M9 19v2m6-2v2M3 9h2m-2 6h2m14-6h2m-2 6h2" />
                <rect x="7" y="7" width="10" height="10" rx="2" />
                <circle cx="12" cy="12" r="2" />
              </svg>
            </div>
          </div>
          <p className="s6-text text-xl font-normal text-white/85 sm:text-2xl">
            An AI agent understands you.
          </p>
        </div>

        {/* 7 */}
        <div className={`s7 ${SCENE_BASE}`}>
          <div
            className="w-full max-w-lg space-y-5 px-6 text-sm sm:text-base"
            style={{ fontFamily: MONO_FONT }}
          >
            <p className="min-h-[1.3em] text-cyan-300">
              <span className="s7-l1" />
            </p>
            <p className="min-h-[1.3em] text-[#CF9FFF]">
              <span className="s7-l2" />
            </p>
            <p className="min-h-[1.3em] text-amber-300">
              <span className="s7-l3" />
            </p>
            <p className="min-h-[1.3em] text-emerald-400">
              <span className="s7-l4" />
            </p>
          </div>
        </div>

        {/* 8 */}
        <div className={`s8 ${SCENE_BASE} flex-col gap-4`}>
          <p className="s8-done text-5xl font-bold tracking-tight text-emerald-400 sm:text-7xl lg:text-8xl">
            Done.
          </p>
          <p
            className="s8-time text-base text-white/60 sm:text-lg"
            style={{ fontFamily: MONO_FONT }}
          >
            47 seconds.
          </p>
        </div>

        {/* 9 */}
        <div className={`s9 ${SCENE_BASE}`}>
          <p className="s9-text text-2xl font-medium tracking-tight text-white sm:text-4xl">
            Here&apos;s how.
          </p>
        </div>

        {/* 10 */}
        <div className={`s10 ${SCENE_BASE} flex-col items-center gap-4`}>
          <div className="relative flex flex-col items-center justify-center mb-2">
            <div className="s10-qr grid grid-cols-5 gap-1">
              {Array.from({ length: 25 }).map((_, i) => (
                <div
                  key={i}
                  className={`s10-cell h-5 w-5 rounded-[2px] sm:h-6 sm:w-6 ${
                    [0, 1, 2, 4, 5, 6, 10, 12, 14, 18, 19, 20, 22, 23, 24].includes(
                      i,
                    )
                      ? "bg-[#CF9FFF]"
                      : "bg-white/10"
                  }`}
                />
              ))}
            </div>
            <p
              className="s10-label mt-3 text-xs text-white/60 sm:text-sm"
              style={{ fontFamily: MONO_FONT }}
            >
              QR Code
            </p>
            <div className="s10-lock absolute">
              <svg
                viewBox="0 0 24 24"
                className="h-14 w-14 text-emerald-400 sm:h-16 sm:w-16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            </div>
          </div>
          <p className="s10-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            One scan to connect.
          </p>
          <p className="s10-sub text-center text-base text-white/60 sm:text-lg">
            Encrypted. Peer-to-peer. No cloud. No open ports.
          </p>
        </div>

        {/* Replica */}
        <div className={`s-replica ${SCENE_BASE} flex-col items-center gap-6`}>
          <div className="s-replica-phone relative flex h-[220px] w-[125px] flex-col overflow-hidden rounded-[22px] border border-[#CF9FFF]/35 bg-[#09090d] sm:h-[270px] sm:w-[155px]">
            <div
              className="s-replica-screen flex items-center justify-center bg-[#6D28D9]/25"
              style={{ flex: "0 0 45%" }}
            >
              <span
                className="text-[10px] text-[#CF9FFF]"
                style={{ fontFamily: MONO_FONT }}
              >
                Screen
              </span>
            </div>
            <div className="flex h-[6px] items-center justify-center bg-white/[0.04]">
              <div className="s-replica-line h-[4px] w-[40px] rounded-full bg-[#CF9FFF]/60" />
            </div>
            <div className="flex flex-1 flex-col bg-white/[0.03] px-2 pt-2">
              <div className="s-replica-line h-1 w-3/4 rounded-full bg-white/15" />
              <div className="s-replica-line mt-1.5 h-1 w-1/2 rounded-full bg-white/10" />
              <div className="s-replica-line mt-1.5 h-1 w-2/3 rounded-full bg-[#CF9FFF]/35" />
              <div className="s-replica-line mt-1.5 h-1 w-1/3 rounded-full bg-white/10" />
            </div>
          </div>
          <p className="s-replica-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            See your desktop. Live.
          </p>
          <p className="s-replica-sub text-center text-base text-white/60 sm:text-lg">
            Pinch to zoom. Pan around. Landscape joystick control.
          </p>
        </div>

        {/* 11 */}
        <div className={`s11 ${SCENE_BASE} flex-col gap-6`}>
          <svg
            viewBox="0 0 24 24"
            className="s11-icon h-14 w-14 text-[#CF9FFF] sm:h-16 sm:w-16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.2}
          >
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <line x1="8" y1="21" x2="16" y2="21" />
            <line x1="12" y1="17" x2="12" y2="21" />
          </svg>
          <p className="s11-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Your computer does the work.
          </p>
          <p className="s11-sub text-center text-base text-white/60 sm:text-lg">
            Runs on your machine. Full access to your apps, files, and tools.
          </p>
        </div>

        {/* 12 */}
        <div className={`s12 ${SCENE_BASE} flex-col gap-6 px-6`}>
          <p className="s12-title text-center text-xl font-medium text-white sm:text-3xl">
            33 built-in tools. From terminal to browser.
          </p>
          <div className="max-w-lg space-y-3 text-center text-base text-white/70 sm:text-lg">
            {[
              "Run commands. Read logs. Restart services.",
              "Open apps. Browse via PinchTab CDP. Fill forms.",
              "Move windows. Resize layouts. Control any app.",
              "Read files. Edit code. Inspect spreadsheets & PDFs.",
              "33 built-in capabilities. Extensible with custom skills.",
            ].map((line) => (
              <p key={line} className="s12-line">
                {line}
              </p>
            ))}
          </div>
        </div>

        {/* Models */}
        <div className={`s-models ${SCENE_BASE} flex-col gap-8`}>
          <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
            {["Gemini", "OpenAI", "Claude", "OpenRouter"].map((name) => (
              <div
                key={name}
                className="s-models-name flex items-center gap-2 rounded-lg border border-white/15 bg-[#09090d] px-4 py-2.5"
              >
                <span className="h-2 w-2 rounded-full bg-[#CF9FFF]" />
                <span
                  className="text-sm text-white/90 sm:text-base"
                  style={{ fontFamily: MONO_FONT }}
                >
                  {name}
                </span>
              </div>
            ))}
          </div>
          <p className="s-models-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Any model. Your keys.
          </p>
          <p className="s-models-sub text-center text-base text-white/60 sm:text-lg">
            4 providers. 20+ models. Switch anytime from your phone.
          </p>
        </div>

        {/* Subscriptions */}
        <div className={`s-sub ${SCENE_BASE} flex-col items-center gap-7`}>
          <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
            {[
              { name: "Claude Pro/Max", c: "text-[#D4A27F]" },
              { name: "Gemini Pro", c: "text-[#CF9FFF]" },
              { name: "ChatGPT Plus", c: "text-[#10A37F]" },
            ].map((s) => (
              <div
                key={s.name}
                className="s-sub-badge flex items-center gap-2 rounded-lg border border-white/15 bg-[#09090d] px-4 py-2.5"
              >
                <span
                  className="rounded bg-[#CF9FFF] px-1.5 py-0.5 text-[10px] font-bold text-[#160A2B]"
                  style={{ fontFamily: MONO_FONT }}
                >
                  SUB
                </span>
                <span
                  className={`text-sm sm:text-base ${s.c}`}
                  style={{ fontFamily: MONO_FONT }}
                >
                  {s.name}
                </span>
              </div>
            ))}
          </div>
          <p className="s-sub-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Or your subscription. Zero API keys.
          </p>
          <div className="flex flex-col items-center gap-2 max-w-md text-center">
            <p className="s-sub-detail text-base text-white/65 sm:text-lg">
              Already paying for Claude, Gemini, or ChatGPT?
            </p>
            <p className="s-sub-detail text-base text-white/65 sm:text-lg">
              RemoteDots AI routes through your local CLI &mdash; no extra cost.
            </p>
          </div>
          <p
            className="s-sub-note text-xs text-[#CF9FFF]"
            style={{ fontFamily: MONO_FONT }}
          >
            CLI Proxy · :3456 · :3457 · :3458
          </p>
        </div>

        {/* Skills */}
        <div className={`s-skills ${SCENE_BASE} flex-col gap-8 px-6`}>
          <div className="s-skills-file w-full max-w-xs rounded-xl border border-white/15 bg-[#09090d] p-5">
            <p
              className="text-xs text-[#CF9FFF] sm:text-sm"
              style={{ fontFamily: MONO_FONT }}
            >
              SKILL.md
            </p>
            <div className="mt-2">
              <span
                className="s-skills-typed whitespace-pre-wrap text-xs text-white/80 sm:text-sm"
                style={{ fontFamily: MONO_FONT }}
              />
            </div>
          </div>
          <p className="s-skills-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Extend with skills.
          </p>
          <p className="s-skills-sub text-center text-base text-white/60 sm:text-lg">
            Drop a file. Teach your agent new workflows.
          </p>
        </div>

        {/* Custom instructions */}
        <div className={`s-instruct ${SCENE_BASE} flex-col gap-8 px-6`}>
          <div className="s-instruct-card w-full max-w-xs rounded-xl border border-white/15 bg-[#09090d] p-5">
            <p
              className="text-[10px] uppercase tracking-widest text-white/50"
              style={{ fontFamily: MONO_FONT }}
            >
              Custom Instructions
            </p>
            <div className="mt-3">
              <span
                className="s-instruct-typed whitespace-pre-wrap text-xs text-white/85 sm:text-sm"
                style={{ fontFamily: MONO_FONT }}
              />
            </div>
          </div>
          <p className="s-instruct-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Your rules. Built in.
          </p>
          <p className="s-instruct-sub text-center text-base text-white/60 sm:text-lg">
            Shape how the agent behaves, right from your phone.
          </p>
        </div>

        {/* 13 */}
        <div className={`s13 ${SCENE_BASE}`}>
          <p className="px-6 text-center text-2xl font-medium tracking-tight sm:text-4xl lg:text-5xl">
            <span className="s13-main text-white">Built with </span>
            <span className="s13-warn inline-block text-emerald-400">
              security first.
            </span>
          </p>
        </div>

        {/* 14 */}
        <div className={`s14 ${SCENE_BASE} flex-col gap-8 px-6`}>
          <div className="s14-card w-full max-w-sm rounded-2xl border border-amber-400/35 bg-[#09090d] p-6">
            <p
              className="text-sm text-white/80 sm:text-base"
              style={{ fontFamily: MONO_FONT }}
            >
              <span className="text-amber-400">$</span>{" "}
              <span className="s14-cmd" />
            </p>
            <p className="mt-3 text-sm text-amber-300 sm:text-base">
              This could delete files. Allow?
            </p>
            <div className="mt-4 flex gap-3">
              <span className="s14-btn rounded-lg bg-amber-400/20 px-5 py-2 text-sm font-medium text-amber-300">
                Allow
              </span>
              <span className="s14-btn rounded-lg bg-white/10 px-5 py-2 text-sm font-medium text-white/70">
                Deny
              </span>
            </div>
          </div>
        </div>

        {/* Security items */}
        <div className={`s-secure ${SCENE_BASE} flex-col gap-5 px-6`}>
          <div className="flex max-w-sm flex-col gap-5">
            {[
              "End-to-end encrypted. Peer-to-peer.",
              "Direct connection. No cloud relay. No open ports.",
              "Nothing runs without biometric device pairing first.",
            ].map((txt) => (
              <div key={txt} className="s-secure-item flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
                <p className="text-base text-white/85 sm:text-lg">{txt}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Device Management */}
        <div className={`s-devices ${SCENE_BASE} flex-col gap-7 px-6`}>
          <div className="s-devices-card w-full max-w-sm rounded-2xl border border-white/15 bg-[#09090d] p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="s-devices-dot h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <div className="flex-1 min-w-0">
                <p
                  className="s-devices-info text-sm text-white sm:text-base"
                  style={{ fontFamily: MONO_FONT }}
                >
                  Alex&apos;s Phone
                </p>
                <p
                  className="s-devices-info text-xs text-emerald-400"
                  style={{ fontFamily: MONO_FONT }}
                >
                  Connected via Local Network
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 mb-3 opacity-60">
              <div className="h-2.5 w-2.5 rounded-full bg-white/40" />
              <div className="flex-1 min-w-0">
                <p
                  className="s-devices-info text-sm text-white/80"
                  style={{ fontFamily: MONO_FONT }}
                >
                  Work Tablet
                </p>
                <p
                  className="s-devices-info text-xs text-white/50"
                  style={{ fontFamily: MONO_FONT }}
                >
                  Cloudflare Tunnel
                </p>
              </div>
            </div>
            <div className="s-devices-alert flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2">
              <span
                className="text-xs text-emerald-300"
                style={{ fontFamily: MONO_FONT }}
              >
                Device Connected
              </span>
            </div>
          </div>
          <p className="s-devices-text text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Know who&apos;s connected.
          </p>
          <p className="s-devices-sub text-center text-base text-white/60 sm:text-lg">
            Live status. Geo-location. Instant revocation.
          </p>
        </div>

        {/* Away Problem */}
        <div className={`s-away ${SCENE_BASE} flex-col gap-6 px-6`}>
          <div className="s-away-problem flex flex-col items-center gap-4">
            <p className="text-center text-xl font-medium tracking-tight text-white sm:text-3xl min-h-[1.4em]">
              <span className="s-away-typed" />
            </p>
            <span className="s-away-warn rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs text-amber-300">
              Unattended Desk
            </span>
          </div>
        </div>

        {/* Away Lock */}
        <div className={`s-away-lock ${SCENE_BASE} flex-col gap-4`}>
          <div className="s-away-laptop relative flex flex-col items-center">
            <div className="s-away-screen relative flex h-44 w-68 sm:h-52 sm:w-80 items-center justify-center rounded-lg border border-white/15 bg-[#09090d]">
              <div className="s-away-pin flex flex-col items-center gap-3 px-10">
                <svg
                  className="s-away-lock-icon h-8 w-8 text-[#CF9FFF]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <div className="flex gap-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-3 w-3 rounded-full border-2 border-white/45"
                    />
                  ))}
                </div>
                <p
                  className="text-xs text-white/60"
                  style={{ fontFamily: MONO_FONT }}
                >
                  AWAY MODE
                </p>
              </div>
            </div>
            <div className="mt-1 h-2 w-32 rounded-b bg-white/15" />
          </div>
          <p className="text-lg font-medium text-white sm:text-xl">
            Away Mode locks the screen.
          </p>
        </div>

        {/* Away Split */}
        <div className={`s-away-split ${SCENE_BASE} flex-col gap-6`}>
          <div className="flex items-end justify-center gap-6 sm:gap-12">
            <div className="s-away-left flex flex-col items-center">
              <div className="flex h-[130px] w-[180px] sm:h-[160px] sm:w-[240px] items-center justify-center rounded-t-lg border border-b-0 border-white/15 bg-black">
                <span className="text-xs text-white/50">PIN Overlay</span>
              </div>
              <div className="h-[6px] w-[196px] sm:w-[260px] rounded-b-md border border-t-0 border-white/15 bg-white/10" />
              <span className="mt-2 text-xs text-white/55">Physical screen</span>
            </div>

            <div className="s-away-right flex flex-col items-center">
              <div className="relative flex h-[160px] w-[86px] sm:h-[195px] sm:w-[100px] flex-col items-center justify-center rounded-[18px] border border-[#CF9FFF]/40 bg-[#09090d]">
                <div className="flex h-[108px] w-[64px] sm:h-[135px] sm:w-[76px] items-center justify-center rounded-md bg-emerald-950/50 border border-emerald-400/30">
                  <span
                    className="text-[10px] text-emerald-300"
                    style={{ fontFamily: MONO_FONT }}
                  >
                    LIVE
                  </span>
                </div>
              </div>
              <span className="mt-2 text-xs text-white/55">Your phone</span>
            </div>
          </div>
          <p className="s-away-caption text-center text-2xl font-medium tracking-tight text-white sm:text-3xl">
            You keep watching. They see nothing.
          </p>
          <div className="flex flex-col gap-2 text-center">
            <p className="s-away-feat text-sm text-emerald-300 sm:text-base">
              &#10003; Keyboard locked &mdash; only PIN keys work locally
            </p>
            <p className="s-away-feat text-sm text-emerald-300 sm:text-base">
              &#10003; Instant security notifications on mobile
            </p>
          </div>
        </div>

        {/* 15 */}
        <div className={`s15 ${SCENE_BASE} flex-col gap-8`}>
          <p className="s15-title text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Works everywhere.
          </p>
          <div className="flex flex-wrap justify-center gap-6 sm:gap-10 text-white/75">
            {["Windows", "macOS", "Linux", "Android", "iOS (Soon)"].map(
              (name) => (
                <div
                  key={name}
                  className="s15-platform rounded-xl border border-white/15 bg-[#09090d] px-4 py-2.5 text-sm"
                >
                  {name}
                </div>
              ),
            )}
          </div>
        </div>

        {/* 16 */}
        <div className={`s16 ${SCENE_BASE} flex-col gap-6`}>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:gap-x-8">
            {["Download.", "Launch.", "Scan.", "Talk."].map((word) => (
              <span
                key={word}
                className="s16-word text-2xl font-medium tracking-tight text-white sm:text-4xl lg:text-5xl"
              >
                {word}
              </span>
            ))}
          </div>
          <p
            className="s16-sub text-sm text-[#CF9FFF]"
            style={{ fontFamily: MONO_FONT }}
          >
            60 seconds to get started.
          </p>
        </div>

        {/* 17: Finale */}
        <div className={`s17 ${SCENE_BASE} flex-col gap-6`}>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="s17-mark">
              <CircuitLogoSvg size="52px" />
            </div>
            <span className="s17-name text-3xl font-semibold tracking-tight text-[#CF9FFF] sm:text-6xl" />
          </div>
          <p className="s17-tagline text-base text-white/75 sm:text-lg">
            Your desktop, from anywhere.
          </p>
        </div>
        </div>
      </div>

      {/* Fixed Bottom Controls for Desktop & Mobile */}
      <div className="fixed bottom-4 inset-x-0 z-40 px-4">
        <div className="mx-auto max-w-xl rounded-full border border-white/15 bg-[#09090d]/95 backdrop-blur-md px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xl">
          <Link
            href="/#remote-ai-how-it-works"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>

          <button
            type="button"
            onClick={() => setAutoplaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#CF9FFF] hover:bg-[#BE84FF] px-4 py-1.5 text-xs font-semibold text-[#160A2B] transition-colors"
          >
            {autoplaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause Story</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Auto-Play</span>
              </>
            )}
          </button>

          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#CF9FFF]/60 px-3.5 py-1.5 text-xs font-medium text-[#CF9FFF] hover:bg-[#CF9FFF] hover:text-[#160A2B] transition-colors"
          >
            <span>Explore Features</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
