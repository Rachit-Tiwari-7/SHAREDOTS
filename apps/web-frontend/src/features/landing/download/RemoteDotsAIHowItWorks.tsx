"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Cpu, Lock, Play, Smartphone } from "lucide-react";

const EASING = "cubic-bezier(0.16, 1, 0.3, 1)";
const WAVE_COLORS = ["#095BB9", "#1d4ed8", "#06B6D4", "#7C3AED", "#095BB9"];
export const MONO_FONT = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

/** Smooth deterministic 3D value noise for flowing wave ribbons. */
function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function waveNoise(x: number, y: number, z: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = fade(x - xi);
  const yf = fade(y - yi);
  const zf = fade(z - zi);

  const c000 = hash3(xi, yi, zi);
  const c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi);
  const c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1);
  const c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1);
  const c111 = hash3(xi + 1, yi + 1, zi + 1);

  const x00 = lerp(c000, c100, xf);
  const x10 = lerp(c010, c110, xf);
  const x01 = lerp(c001, c101, xf);
  const x11 = lerp(c011, c111, xf);
  const y0 = lerp(x00, x10, yf);
  const y1 = lerp(x01, x11, yf);
  return lerp(y0, y1, zf) * 2 - 1;
}

export function SectionWavyCanvas({ fixed = false }: { fixed?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let nt = 0;
    let frameId = 0;

    const resize = () => {
      if (fixed) {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
      } else {
        const rect = parent.getBoundingClientRect();
        width = Math.max(1, Math.floor(rect.width));
        height = Math.max(1, Math.floor(rect.height));
      }
      canvas.width = width;
      canvas.height = height;
      ctx.filter = "blur(6px)";
    };

    const drawFrame = () => {
      ctx.fillStyle = "#000000";
      ctx.globalAlpha = 0.16;
      ctx.fillRect(0, 0, width, height);

      nt += 0.0012;
      for (let i = 0; i < WAVE_COLORS.length; i++) {
        ctx.beginPath();
        ctx.lineWidth = 15;
        ctx.strokeStyle = WAVE_COLORS[i];
        for (let x = 0; x <= width; x += 6) {
          const y = waveNoise(x / 800, 0.3 * i, nt) * 100 + height * 0.5;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    resize();
    ctx.fillStyle = "#000000";
    ctx.globalAlpha = 1;
    ctx.fillRect(0, 0, width, height);

    if (prefersReduced) {
      drawFrame();
      return;
    }

    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    if (fixed) window.addEventListener("resize", resize);

    const loop = () => {
      drawFrame();
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      if (fixed) window.removeEventListener("resize", resize);
    };
  }, [fixed]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 z-0 overflow-hidden`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      {!fixed && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black to-transparent" />
        </>
      )}
    </div>
  );
}

export function FadeUp({
  visible,
  delay,
  children,
  className = "",
}: {
  visible: boolean;
  delay: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(20px)",
        transition: `opacity 0.6s ${EASING}, transform 0.6s ${EASING}`,
        transitionDelay: `${delay}ms`,
        willChange: visible ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

function CardHeader({ label, sub }: { label: string; sub: string }) {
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

function ChatBubble({
  text,
  variant,
}: {
  text: string;
  variant: "user" | "alt";
}) {
  const cls =
    variant === "user"
      ? "bg-[#6D28D9]/25 border border-[#8B5CF6]/35 text-white"
      : "bg-[#09090d] border border-white/[0.08] text-white/85";
  return (
    <div className={`self-end rounded-xl rounded-br-sm px-4 py-2.5 max-w-[94%] ${cls}`}>
      <p className="text-[13px] leading-snug">{text}</p>
    </div>
  );
}

function AnimDots() {
  return (
    <div className="flex items-center gap-1 shrink-0">
      {[0, 1, 2].map((d) => (
        <span
          key={d}
          className="inline-block h-1.5 w-1.5 rounded-full bg-[#A78BFA] animate-pulse"
          style={{ animationDelay: `${d * 200}ms` }}
        />
      ))}
    </div>
  );
}

/* Card 1 - Speak or Type */
function InputCard() {
  return (
    <div className="flex flex-col gap-4 p-6 md:p-7">
      <CardHeader label="Your Phone" sub="Voice or Text" />

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5 self-start">
          <div className="flex items-end gap-[3px] h-4">
            {[1, 1.6, 2.4, 1.9, 2.8, 1.5, 2.1, 1.1].map((h, i) => (
              <span
                key={i}
                className="inline-block w-[3px] rounded-full bg-[#A78BFA] animate-pulse"
                style={{
                  height: `${Math.round(h * 6)}px`,
                  opacity: 0.45 + (h / 3) * 0.55,
                  animationDelay: `${i * 110}ms`,
                }}
              />
            ))}
          </div>
          <span className="text-xs text-white/55">Voice input</span>
        </div>

        <ChatBubble
          text="Open Chrome and search for flights to Tokyo"
          variant="user"
        />
        <ChatBubble
          text="Take a screenshot and summarize what you see"
          variant="alt"
        />
      </div>

      <p className="text-[13px] text-white/60 leading-relaxed mt-auto">
        Speak naturally or type &mdash; your phone understands what you want done on your desktop.
      </p>
    </div>
  );
}

/* Card 2 - Mobile Router */
function IntentCard() {
  return (
    <div className="flex flex-col gap-4 p-6 md:p-7">
      <CardHeader label="Mobile Router" sub="Understands Intent" />

      <p className="text-[13px] text-white/75 leading-relaxed">
        The conversation model classifies each request &mdash; quick answers stay on your phone while desktop tasks dispatch to your PC.
      </p>

      <div className="flex flex-col divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#09090d] overflow-hidden">
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <span className="shrink-0 flex items-center justify-center h-5 w-5 rounded-full bg-[#7C3AED]/30 text-xs font-medium text-[#C4B5FD]">
            1
          </span>
          <span className="text-[13px] text-white/85">
            Transcribes voice to text (STT)
          </span>
        </div>
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <span className="shrink-0 flex items-center justify-center h-5 w-5 rounded-full bg-[#7C3AED]/30 text-xs font-medium text-[#C4B5FD]">
            2
          </span>
          <span className="text-[13px] text-white/85">
            Classifies chat reply vs. desktop task
          </span>
        </div>
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <span className="shrink-0 flex items-center justify-center h-5 w-5 rounded-full bg-[#7C3AED]/30 text-xs font-medium text-[#C4B5FD]">
            3
          </span>
          <span className="text-[13px] text-white/85 flex-1">
            Dispatches action to desktop
          </span>
          <AnimDots />
        </div>
      </div>

      <p className="text-[13px] text-white/60 leading-relaxed mt-auto">
        Use API keys or your existing ChatGPT Plus, Claude, or Gemini CLI subscription.
      </p>
    </div>
  );
}

/* Card 3 - Encrypted Connection */
function TunnelCard() {
  return (
    <div className="flex flex-col gap-4 p-6 md:p-7">
      <CardHeader label="Encrypted Tunnel" sub="Phone &rarr; Desktop" />

      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090d] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-white/60" />
          <span className="text-[13px] text-white/90 font-medium">
            DTLS End-to-End
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-emerald-400">
            Connected
          </span>
        </div>
      </div>

      <div className="flex flex-col divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#09090d] overflow-hidden">
        {[
          { path: "Same Wi-Fi", desc: "Fastest LAN route", active: true },
          { path: "Tailscale VPN", desc: "Private mesh", active: false },
          { path: "Cloudflare Tunnel", desc: "Works anywhere", active: false },
        ].map((r) => (
          <div key={r.path} className="flex items-center gap-2.5 px-3.5 py-2.5">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                r.active ? "bg-emerald-400" : "bg-white/25"
              }`}
            />
            <span
              className={`text-[13px] flex-1 ${
                r.active ? "text-white font-medium" : "text-white/65"
              }`}
            >
              {r.path}
            </span>
            <span className="text-xs text-white/45">{r.desc}</span>
          </div>
        ))}
      </div>

      <p className="text-[13px] text-white/60 leading-relaxed mt-auto">
        Selects the lowest-latency WebRTC route automatically with live desktop video.
      </p>
    </div>
  );
}

/* Card 4 - Safety Check */
function SecurityCard() {
  return (
    <div className="flex flex-col gap-4 p-6 md:p-7">
      <CardHeader label="Safety Check" sub="Dual-Tool Evaluator" />

      <p className="text-[13px] text-white/75 leading-relaxed">
        Every desktop action is evaluated before running so destructive commands never slip through silently.
      </p>

      <div className="flex flex-col divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#09090d] overflow-hidden">
        {[
          { action: "Open VS Code", route: "Safe", tone: "green" },
          { action: "Run pytest suite", route: "Safe", tone: "green" },
          { action: "Delete system files", route: "Blocked", tone: "red" },
          { action: "Run untrusted script", route: "Sandbox", tone: "amber" },
        ].map((r) => (
          <div key={r.action} className="flex items-center justify-between gap-2 px-3.5 py-2">
            <span className="text-[13px] text-white/85">{r.action}</span>
            <span
              className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${
                r.tone === "green"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : r.tone === "red"
                    ? "bg-red-500/15 text-red-400"
                    : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {r.route}
            </span>
          </div>
        ))}
      </div>

      <p className="text-[13px] text-white/60 leading-relaxed mt-auto">
        High-risk steps pause for mobile confirmation; Away Mode locks your screen behind a PIN.
      </p>
    </div>
  );
}

/* Card 5 - AI Agent Executes */
function AgentCard() {
  return (
    <div className="flex flex-col gap-4 p-6 md:p-7">
      <CardHeader label="AI Agent" sub="Autonomous Execution" />

      <p className="text-[13px] text-white/75 leading-relaxed">
        Breaks requests into concrete steps, inspects UI elements visually, and drives apps or terminal tools.
      </p>

      <div className="flex flex-col divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#09090d] overflow-hidden">
        {[
          { step: "Opens Chrome", running: false },
          { step: 'Searches "flights to Tokyo"', running: false },
          { step: "Reads screen elements (OmniParser)", running: false },
          { step: "Selects matching itinerary", running: true },
        ].map((step) => (
          <div key={step.step} className="flex items-center gap-2.5 px-3.5 py-2.5">
            <span
              className={`shrink-0 h-2 w-2 rounded-full ${
                step.running
                  ? "bg-[#8B5CF6] animate-pulse"
                  : "bg-emerald-400/80"
              }`}
            />
            <span className="text-[13px] text-white/85">{step.step}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2.5 mt-auto pt-1">
        <AnimDots />
        <span className="text-[13px] text-white/65">
          Streaming progress &amp; screenshots to your phone
        </span>
      </div>
    </div>
  );
}

/* Card 6 - Your Desktop */
function HostCard() {
  return (
    <div className="flex flex-col gap-4 p-6 md:p-7">
      <CardHeader label="Your Desktop" sub="Windows · macOS · Linux" />

      <div className="grid grid-cols-2 gap-2">
        {[
          { name: "Terminal", detail: "Any shell command" },
          { name: "GUI Control", detail: "Click, type, scroll" },
          { name: "Browser", detail: "PinchTab CDP" },
          { name: "Joystick", detail: "Manual gamepad" },
          { name: "File System", detail: "Read, edit, find" },
          { name: "Away Mode", detail: "PIN privacy lock" },
        ].map((t) => (
          <div
            key={t.name}
            className="rounded-lg bg-[#09090d] border border-white/[0.08] px-3 py-2"
          >
            <span className="block text-[13px] font-medium text-white">
              {t.name}
            </span>
            <span className="block text-xs text-white/55">{t.detail}</span>
          </div>
        ))}
      </div>

      <div
        className="rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5 mt-auto"
        style={{ fontFamily: MONO_FONT }}
      >
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-500/60" />
        </div>
        <div className="text-xs leading-relaxed">
          <span className="text-white/40">$</span>{" "}
          <span className="text-white/80">Opening Chrome...</span>
          <br />
          <span className="text-white/40">$</span>{" "}
          <span className="text-white/80">
            Searching &quot;flights to Tokyo&quot;
          </span>
          <br />
          <span className="text-white/40">$</span>{" "}
          <span className="text-[#C4B5FD]">
            Reading screen... 14 elements found
          </span>
          <span className="inline-block ml-1 animate-pulse text-[#C4B5FD]">
            &#9612;
          </span>
        </div>
      </div>
    </div>
  );
}

const STAGES = [
  {
    icon: Smartphone,
    category: "Your Phone",
    title: "Speak naturally, AI understands",
    desc: "Speak or type naturally on your phone. The mobile router decides whether to answer right away or hand execution to your PC.",
  },
  {
    icon: Lock,
    category: "The Bridge",
    title: "Encrypted, direct, no cloud storage",
    desc: "Commands and live 60fps desktop video travel directly over DTLS-encrypted WebRTC via Wi-Fi, Tailscale, or Cloudflare Tunnel.",
  },
  {
    icon: Cpu,
    category: "Your Desktop",
    title: "AI does the work \u2014 or take manual control",
    desc: "The desktop agent executes tools with visual grounding while updating you live, or you can switch to the landscape joystick anytime.",
  },
];

export default function RemoteDotsAIHowItWorks() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.08 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="remote-ai-how-it-works"
      aria-label="How RemoteDots AI Works"
      className="relative w-full scroll-mt-24 overflow-hidden pt-28 pb-24 px-6 md:px-10 bg-black text-white border-t border-white/10"
      style={{
        fontFamily: "'Times New Roman', Times, serif",
      }}
    >
      <SectionWavyCanvas />

      <div ref={containerRef} className="relative z-10 mx-auto max-w-[1280px]">
        <FadeUp visible={visible} delay={0} className="mb-4 text-center">
          <div className="tag-label justify-center mb-4">
            <span className="tag-indicator" />
            <span className="tag-text">RemoteDots AI</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-medium tracking-[-0.02em] text-white">
            How RemoteDots AI Works
          </h2>
        </FadeUp>

        <FadeUp visible={visible} delay={50} className="mb-14 text-center">
          <p className="mx-auto max-w-2xl text-base md:text-lg leading-relaxed text-white/65">
            You speak or type on your phone, encrypted WebRTC bridges the path,
            and your desktop executes safely &mdash; all in one continuous loop.
          </p>
        </FadeUp>

        {/* Architecture diagram */}
        <div
          role="region"
          aria-label="RemoteDots AI Phone-to-Desktop Pipeline"
          className="space-y-5 mb-5"
        >
          {/* Row 1: Phone -> Tunnel */}
          <FadeUp visible={visible} delay={100}>
            <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/45 to-transparent"
              />
              <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
                <InputCard />
                <IntentCard />
                <TunnelCard />
              </div>
            </div>
          </FadeUp>

          {/* Row 2: Desktop Safety -> Agent -> Host */}
          <FadeUp visible={visible} delay={220}>
            <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/45 to-transparent"
              />
              <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
                <SecurityCard />
                <AgentCard />
                <HostCard />
              </div>
            </div>
          </FadeUp>
        </div>

        {/* 3 Stage Summary Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {STAGES.map((stage, i) => {
            const Icon = stage.icon;
            return (
              <FadeUp key={stage.category} visible={visible} delay={340 + i * 80}>
                <div className="h-full rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden p-6 transition-colors hover:border-[#8B5CF6]/45">
                  <div className="-mx-6 -mt-6 mb-4 flex items-center gap-2 px-6 py-3 bg-[#333333] border-b border-white/[0.12]">
                    <Icon className="w-4 h-4 text-[#DDD6FE]" />
                    <span className="text-xs font-medium tracking-wider uppercase text-white/85">
                      {stage.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-medium leading-snug text-white mb-2">
                    {stage.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-white/65">
                    {stage.desc}
                  </p>
                </div>
              </FadeUp>
            );
          })}
        </div>

        <FadeUp
          visible={visible}
          delay={580}
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5"
        >
          <Link
            href="/how-it-works"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full border border-[#A855F7] bg-[#CF9FFF] px-6 py-3 text-sm font-semibold text-[#160A2B] transition-colors hover:bg-[#BE84FF]"
          >
            <span>Explore full features</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>

          <Link
            href="/animated-explainer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full border border-[#CF9FFF] bg-[#09090d] px-6 py-3 text-sm font-semibold text-[#CF9FFF] transition-colors hover:bg-[#CF9FFF] hover:text-[#160A2B]"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>See the animated explainer</span>
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}
