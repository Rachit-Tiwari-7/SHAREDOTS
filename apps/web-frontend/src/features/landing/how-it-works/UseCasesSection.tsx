"use client";

import React, { useEffect, useRef, useState } from "react";
import { Shield, Users, Zap } from "lucide-react";
import { FadeUp, MONO_FONT } from "../download/RemoteDotsAIHowItWorks";

function JourneyHeader({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="-mx-6 md:-mx-7 -mt-6 md:-mt-7 mb-1 flex items-center justify-between gap-2 px-6 md:px-7 py-3 bg-[#333333] border-b border-white/[0.12]">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-[#A78BFA] shrink-0" />
        <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/95">
          {label}
        </span>
      </div>
      <span className="text-xs text-white/75">{sub}</span>
    </div>
  );
}

function Pill({ label }: { label: string }) {
  return (
    <span className="inline-block rounded-full bg-[#7C3AED]/20 border border-[#8B5CF6]/35 px-3 py-1 text-xs text-[#DDD6FE]">
      {label}
    </span>
  );
}

function VoiceBars() {
  return (
    <div className="flex items-end gap-1 h-4">
      {[0.55, 1, 0.45, 0.85, 0.65].map((scale, i) => (
        <span
          key={i}
          className="inline-block w-[3px] rounded-full bg-[#A78BFA] animate-pulse"
          style={{
            height: `${Math.round(scale * 16)}px`,
            animationDelay: `${i * 130}ms`,
          }}
        />
      ))}
    </div>
  );
}

/* Journey 1: Alex - Production Outage */
function AlexJourney() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
      <div className="flex flex-col gap-4 p-6 md:p-7">
        <JourneyHeader label="Production Outage" sub="Voice &rarr; CLI" />

        <div className="rounded-xl bg-[#333333] border border-white/[0.14] p-4 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <VoiceBars />
            <span className="text-xs text-white/75 ml-auto">Voice Input</span>
          </div>
          <div className="rounded-lg bg-black/40 border border-white/[0.12] px-3.5 py-2.5 text-[13px] text-white/95 leading-relaxed">
            &ldquo;Check the production logs for user-auth. If it&apos;s stalled, restart it.&rdquo;
          </div>
        </div>

        <div
          className="rounded-xl bg-[#333333] border border-white/[0.14] p-4 text-xs leading-relaxed"
          style={{ fontFamily: MONO_FONT }}
        >
          <div className="text-white/75">$ docker logs user-auth --tail 20</div>
          <div className="text-red-300 mt-1">ERROR: health check timeout</div>
          <div className="text-white/75 mt-2">$ docker restart user-auth</div>
          <div className="text-emerald-300 mt-1">
            Up 3 seconds (healthy)
            <span className="inline-block ml-1 animate-pulse text-[#DDD6FE]">
              &#9612;
            </span>
          </div>
          <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-white/[0.12]">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-300">Resolved in 47s</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-4 p-6 md:p-7">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-[#7C3AED]/25 border border-[#8B5CF6]/40 text-sm font-semibold text-[#DDD6FE]">
            A
          </div>
          <div>
            <div className="text-lg font-medium text-white">
              Alex &mdash; Backend Engineer
            </div>
            <div className="text-xs text-white/55">
              On a train &bull; PagerDuty alert firing
            </div>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-white/75">
          PagerDuty fires while Alex is on the train. He opens RemoteDots AI,
          speaks one command, and the agent inspects container logs, finds the
          stalled service, and restarts it. Outage resolved in under a minute
          with no laptop needed.
        </p>

        <div className="flex flex-wrap gap-2">
          <Pill label="WebRTC Tunnel" />
          <Pill label="Voice Input" />
          <Pill label="CLI Execution" />
          <Pill label="Live Video Stream" />
        </div>
      </div>
    </div>
  );
}

/* Journey 2: Sarah - Sandbox Safety */
function SarahJourney() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
      <div className="flex flex-col gap-4 p-6 md:p-7">
        <JourneyHeader label="Security Boundary" sub="Dual-Tool Gate" />

        <div className="rounded-xl bg-[#333333] border border-white/[0.14] p-4 flex flex-col gap-3">
          <div className="rounded-lg bg-black/40 border border-white/[0.12] px-3.5 py-2.5 text-[13px] text-white/95">
            &ldquo;Run render-final.sh, but first delete old temp files in root directory.&rdquo;
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <div className="h-px flex-1 bg-white/[0.1]" />
            <Shield className="w-4 h-4 text-red-400 shrink-0" />
            <span className="text-xs text-white/55">Security Gate</span>
            <div className="h-px flex-1 bg-white/[0.1]" />
          </div>

          <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3.5 py-2 flex items-center gap-2.5">
            <span className="rounded bg-red-500/20 border border-red-500/40 px-2 py-0.5 text-xs font-medium text-red-300">
              BLOCKED
            </span>
            <span className="text-xs text-red-200">
              Root directory deletion rejected
            </span>
          </div>

          <div className="rounded-lg bg-white/[0.04] border border-[#8B5CF6]/30 px-3.5 py-2.5">
            <div className="text-[13px] text-white/85">
              &ldquo;Proceed with render-final.sh only?&rdquo;
            </div>
            <div className="flex gap-2 mt-2">
              <span className="rounded bg-emerald-500/20 border border-emerald-500/35 px-3 py-1 text-xs font-medium text-emerald-300">
                Approve
              </span>
              <span className="rounded bg-white/[0.05] border border-white/[0.1] px-3 py-1 text-xs text-white/60">
                Deny
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-4 p-6 md:p-7">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-[#7C3AED]/25 border border-[#8B5CF6]/40 text-sm font-semibold text-[#DDD6FE]">
            S
          </div>
          <div>
            <div className="text-lg font-medium text-white">
              Sarah &mdash; Motion Designer
            </div>
            <div className="text-xs text-white/55">
              Coffee shop &bull; 4K render deadline
            </div>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-white/75">
          Sarah asks RemoteDots AI to run her render script and casually asks to
          delete temp files at the drive root. The security evaluator blocks the
          destructive action, asks her phone to confirm, and safely runs only the
          render job.
        </p>

        <div className="flex flex-wrap gap-2">
          <Pill label="DualToolEvaluator" />
          <Pill label="Isolated Sandbox" />
          <Pill label="Mobile Approval" />
          <Pill label="Restricted Paths" />
        </div>
      </div>
    </div>
  );
}

/* Journey 3: Marcus - GUI Automation */
function MarcusJourney() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
      <div className="flex flex-col gap-4 p-6 md:p-7">
        <JourneyHeader label="GUI Automation" sub="Visual Navigation" />

        <div className="rounded-xl bg-[#333333] border border-white/[0.14] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-white/80">
            <span>Blender 4.1 Workstation</span>
            <span className="text-[#DDD6FE]">72% paused</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.15] overflow-hidden">
            <div className="h-full w-[72%] rounded-full bg-[#8B5CF6]" />
          </div>

          <div className="rounded-lg border border-dashed border-[#A78BFA]/55 bg-[#6D28D9]/25 p-3">
            <div className="text-xs font-medium text-red-300">
              GPU Memory Error
            </div>
            <div className="text-xs text-white/75 mt-0.5">
              CUDA out of memory &mdash; tile size too large
            </div>
            <div className="flex gap-2 mt-2.5">
              <span className="rounded bg-[#7C3AED]/45 border border-[#A78BFA]/45 px-2.5 py-1 text-xs text-white">
                Retry
              </span>
              <span className="rounded bg-black/35 border border-white/[0.15] px-2.5 py-1 text-xs text-white/75">
                Cancel
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-[#333333] border border-white/[0.14] p-3.5 flex items-center gap-3">
          <VoiceBars />
          <span className="text-[13px] text-white/95">
            &ldquo;Lower the tile size in render settings and hit retry.&rdquo;
          </span>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-4 p-6 md:p-7">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-[#7C3AED]/25 border border-[#8B5CF6]/40 text-sm font-semibold text-[#DDD6FE]">
            M
          </div>
          <div>
            <div className="text-lg font-medium text-white">
              Marcus &mdash; 3D Artist
            </div>
            <div className="text-xs text-white/55">
              Dinner out &bull; Blender render running at home
            </div>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-white/75">
          Marcus left a Blender render running on his workstation. At dinner,
          his phone stream shows a GPU memory popup blocking progress. He tells
          RemoteDots AI to lower the tile size and hit Retry &mdash; OmniParser
          reads the dialog visually, clicks through settings, and resumes the
          render.
        </p>

        <div className="flex flex-wrap gap-2">
          <Pill label="OmniParser Vision" />
          <Pill label="Live WebRTC Stream" />
          <Pill label="Desktop Apps" />
          <Pill label="Landscape Joystick" />
        </div>
      </div>
    </div>
  );
}

const OUTCOMES = [
  {
    icon: Zap,
    category: "Response Time",
    title: "Instant Response",
    desc: "Resolve critical issues in seconds, not minutes &mdash; voice-to-action from anywhere.",
  },
  {
    icon: Shield,
    category: "Safety",
    title: "Safety by Design",
    desc: "Dangerous actions are caught, sandboxed, and confirmed on your phone before execution.",
  },
  {
    icon: Users,
    category: "Remote Control",
    title: "Zero Walkthrough",
    desc: "Control apps, terminals, or visual UI without talking someone else through steps.",
  },
];

export default function UseCasesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.unobserve(el);
        }
      },
      { threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      id="use-cases"
      aria-label="RemoteDots AI Use Cases"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <FadeUp visible={visible} delay={0} className="mb-4 text-center">
          <div className="tag-label justify-center mb-4">
            <span className="tag-indicator" />
            <span className="tag-text">Real-World Scenarios</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-medium tracking-[-0.02em] text-white">
            Use Cases
          </h2>
        </FadeUp>

        <FadeUp visible={visible} delay={60} className="mb-14 text-center">
          <p className="mx-auto max-w-xl text-base md:text-lg leading-relaxed text-white/65">
            Real people, real problems, solved in seconds.
          </p>
        </FadeUp>

        <div className="space-y-5 mb-6">
          <FadeUp visible={visible} delay={100}>
            <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/40 to-transparent"
              />
              <AlexJourney />
            </div>
          </FadeUp>

          <FadeUp visible={visible} delay={180}>
            <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/40 to-transparent"
              />
              <SarahJourney />
            </div>
          </FadeUp>

          <FadeUp visible={visible} delay={260}>
            <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/40 to-transparent"
              />
              <MarcusJourney />
            </div>
          </FadeUp>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {OUTCOMES.map((item, i) => {
            const Icon = item.icon;
            return (
              <FadeUp key={item.category} visible={visible} delay={320 + i * 70}>
                <div className="h-full rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden p-6 hover:border-[#8B5CF6]/45 transition-colors">
                  <div className="-mx-6 -mt-6 mb-4 flex items-center gap-2 px-6 py-3 bg-[#333333] border-b border-white/[0.12]">
                    <Icon className="w-4 h-4 text-[#DDD6FE]" />
                    <span className="text-xs font-medium tracking-wider uppercase text-white/85">
                      {item.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-white/65">
                    {item.desc ===
                    "Resolve critical issues in seconds, not minutes &mdash; voice-to-action from anywhere."
                      ? "Resolve critical issues in seconds, not minutes \u2014 voice-to-action from anywhere."
                      : item.desc}
                  </p>
                </div>
              </FadeUp>
            );
          })}
        </div>
      </div>
    </section>
  );
}
