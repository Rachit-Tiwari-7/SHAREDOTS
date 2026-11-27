"use client";

import React from "react";
import { Layers, Shield, Sliders } from "lucide-react";
import {
  CardTitleBar,
  GlassArchGroup,
  MONO_FONT,
  SectionHeading,
  SummaryCardsGrid,
  type SummaryCardItem,
  useRevealOnView,
} from "./HowItWorksPrimitives";

function GeminiLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <path
        d="M14 0C14 7.732 7.732 14 0 14c7.732 0 14 6.268 14 14 0-7.732 6.268-14 14-14-7.732 0-14-6.268-14-14Z"
        fill="#8B9CF7"
      />
    </svg>
  );
}

function OpenAILogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="#10A37F">
      <path d="M14.949 6.547a3.94 3.94 0 0 0-.348-3.273 4.11 4.11 0 0 0-4.4-1.934A4.1 4.1 0 0 0 8.423.2 4.15 4.15 0 0 0 6.305.086a4.1 4.1 0 0 0-1.891.948 4.04 4.04 0 0 0-1.158 1.753 4.1 4.1 0 0 0-1.563.679A4 4 0 0 0 .554 4.72a3.99 3.99 0 0 0 .502 4.731 3.94 3.94 0 0 0 .346 3.274 4.11 4.11 0 0 0 4.402 1.933c.382.425.852.764 1.377.995.526.231 1.095.35 1.67.346 1.78.002 3.358-1.132 3.901-2.804a4.1 4.1 0 0 0 1.563-.68 4 4 0 0 0 1.14-1.253 3.99 3.99 0 0 0-.506-4.716m-6.097 8.406a3.05 3.05 0 0 1-1.945-.694l.096-.054 3.23-1.838a.53.53 0 0 0 .265-.455v-4.49l1.366.778q.02.011.025.035v3.722c-.003 1.653-1.361 2.992-3.037 2.996m-6.53-2.75a2.95 2.95 0 0 1-.36-2.01l.095.057L5.29 12.09a.53.53 0 0 0 .527 0l3.949-2.246v1.555a.05.05 0 0 1-.022.041L6.473 13.3c-1.454.826-3.311.335-4.15-1.098m-.85-6.94A3.02 3.02 0 0 1 3.07 3.949v3.785a.51.51 0 0 0 .262.451l3.93 2.237-1.366.779a.05.05 0 0 1-.048 0L2.585 9.342a2.98 2.98 0 0 1-1.113-4.094zm11.216 2.571L8.747 5.576l1.362-.776a.05.05 0 0 1 .048 0l3.265 1.86a3 3 0 0 1 1.173 1.207 2.96 2.96 0 0 1-.27 3.2 3.05 3.05 0 0 1-1.36.997V8.279a.52.52 0 0 0-.276-.445m1.36-2.015-.097-.057-3.226-1.855a.53.53 0 0 0-.53 0L6.249 6.153V4.598a.04.04 0 0 1 .019-.04L9.533 2.7a3.07 3.07 0 0 1 3.257.139c.474.325.843.778 1.066 1.303.223.526.289 1.103.191 1.664zM5.503 8.575 4.139 7.8a.05.05 0 0 1-.026-.037V4.049c0-.57.166-1.127.476-1.607s.752-.864 1.275-1.105a3.08 3.08 0 0 1 3.234.41l-.096.054-3.23 1.838a.53.53 0 0 0-.265.455zm.742-1.577 1.758-1 1.762 1v2l-1.755 1-1.762-1z" />
    </svg>
  );
}

function AnthropicLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#D4A27F">
      <path d="M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z" />
    </svg>
  );
}

function OpenRouterLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-10 20 530 460" fill="none">
      <path
        d="M3 248.945C18 248.945 76 236 106 219C136 202 136 202 198 158C276.497 102.293 332 120.945 423 120.945"
        stroke="#F97316"
        strokeWidth="28"
        strokeLinecap="round"
      />
      <path d="M511 121.5L357.25 210.268L357.25 32.7324L511 121.5Z" fill="#F97316" />
      <path
        d="M0 249C15 249 73 261.945 103 278.945C133 295.945 133 295.945 195 339.945C273.497 395.652 329 377 420 377"
        stroke="#F97316"
        strokeWidth="28"
        strokeLinecap="round"
      />
      <path d="M508 376.445L354.25 287.678L354.25 465.213L508 376.445Z" fill="#F97316" />
    </svg>
  );
}

const SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Layers className="w-4 h-4" />,
    category: "CHOICE",
    title: "Pick the best model for the job",
    desc: "Different tasks benefit from different strengths. Pair a fast conversational router with a deep reasoning model or CLI subscription.",
  },
  {
    icon: <Sliders className="w-4 h-4" />,
    category: "CONTROL",
    title: "Configure from your phone",
    desc: "Switch models, providers, and extended thinking anytime from mobile settings — applied immediately without restarting.",
  },
  {
    icon: <Shield className="w-4 h-4" />,
    category: "SECURITY",
    title: "Your credentials, your control",
    desc: "API keys and CLI sessions stay on your own devices — transferred via encrypted QR pairing and stored in your phone's secure enclave.",
  },
];

export default function ModelProvidersSection() {
  const { ref, visible } = useRevealOnView();

  const providers = [
    {
      logo: <GeminiLogo />,
      name: "Google Gemini",
      desc: "Flash, Pro, and CLI models for fast routing, execution, vision, and voice transcription.",
    },
    {
      logo: <OpenAILogo />,
      name: "OpenAI",
      desc: "GPT & o-series models plus Codex CLI subscription proxy and Whisper voice STT.",
    },
    {
      logo: <AnthropicLogo />,
      name: "Anthropic",
      desc: "Claude Opus, Sonnet, and Haiku with optional Extended Thinking for hard debugging.",
    },
    {
      logo: <OpenRouterLogo />,
      name: "OpenRouter",
      desc: "Universal gateway to 300+ models — Grok, Qwen, Mistral, Nemotron, and more.",
    },
  ];

  const roles = [
    {
      role: "Conversation",
      desc: "Understands intent and responds cleanly on mobile",
      badgeClass: "bg-[#095BB9]/25 text-sky-300",
    },
    {
      role: "Execution",
      desc: "Plans tools and drives CLI/GUI workflows on PC",
      badgeClass: "bg-cyan-500/20 text-cyan-300",
    },
    {
      role: "Vision",
      desc: "Selects how screenshots and UI elements are grounded",
      badgeClass: "bg-[#7C3AED]/25 text-[#C4B5FD]",
    },
  ];

  return (
    <section
      id="model-providers"
      aria-label="Model Providers"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <SectionHeading
          tag="BYO Keys or CLI Subscriptions"
          title="Model Providers"
          subtitle="Use API keys or your existing ChatGPT Plus, Claude, or Gemini login — mix and match 4 providers and 20+ models per role."
          visible={visible}
        />

        <GlassArchGroup visible={visible} delay={100} className="mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            {/* Providers */}
            <div className="flex flex-col gap-3.5 p-6">
              <CardTitleBar label="Providers" sub="Keys or Subscriptions" />
              <p className="text-xs text-white/70 leading-relaxed">
                Choose from 4 flagship ecosystems and switch combinations anytime
                from mobile settings.
              </p>
              <div className="flex flex-col gap-2">
                {providers.map((p) => (
                  <div
                    key={p.name}
                    className="flex items-start gap-3 rounded-xl bg-[#333333] border border-white/[0.14] px-3.5 py-2.5"
                  >
                    <span className="shrink-0 mt-0.5">{p.logo}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white">{p.name}</div>
                      <p className="text-xs text-white/75 leading-relaxed mt-0.5">
                        {p.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Three AI Roles */}
            <div className="flex flex-col gap-3.5 p-6">
              <CardTitleBar label="Three AI Roles" sub="Mix & Match" />
              <p className="text-xs text-white/70 leading-relaxed">
                Assign independent models to Conversation, Execution, and Vision — or
                enable CLI Subscription Proxy mode.
              </p>
              <div className="flex flex-col gap-2">
                {roles.map((r) => (
                  <div
                    key={r.role}
                    className="flex items-center gap-3 rounded-xl bg-[#333333] border border-white/[0.14] px-3.5 py-3"
                  >
                    <span
                      className={`shrink-0 h-8 w-8 rounded-lg flex items-center justify-center text-xs font-semibold ${r.badgeClass}`}
                      style={{ fontFamily: MONO_FONT }}
                    >
                      {r.role[0]}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white">{r.role}</div>
                      <p className="text-xs text-white/75 mt-0.5">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-[#333333] border border-[#8B5CF6]/45 px-3.5 py-2.5 text-xs text-white/90 mt-auto">
                Example: run Gemini Flash for ultra-fast chat routing and Claude /
                Codex for multi-file execution.
              </div>
            </div>

            {/* Key & QR Auth */}
            <div className="flex flex-col gap-3.5 p-6">
              <CardTitleBar label="Authentication" sub="QR Pairing" />
              <p className="text-xs text-white/70 leading-relaxed">
                Configure API keys or CLI subscription logins on desktop once —
                encrypted config syncs to your phone via QR scan.
              </p>
              <div className="flex flex-col gap-2">
                {[
                  "Configure API keys or CLI login on desktop",
                  "Scan the QR code from your phone",
                  "Encrypted & stored in phone secure enclave",
                ].map((step, i) => (
                  <div
                    key={step}
                    className="flex items-center gap-2.5 rounded-lg bg-[#333333] border border-white/[0.14] px-3 py-2"
                  >
                    <span
                      className="h-5 w-5 rounded-full bg-[#7C3AED]/40 text-[11px] text-[#DDD6FE] flex items-center justify-center shrink-0"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      {i + 1}
                    </span>
                    <span className="text-xs text-white/90">{step}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-auto">
                {[
                  { name: "Gemini", logo: <GeminiLogo size={16} /> },
                  { name: "OpenAI", logo: <OpenAILogo size={16} /> },
                  { name: "Anthropic", logo: <AnthropicLogo size={16} /> },
                  { name: "OpenRouter", logo: <OpenRouterLogo size={16} /> },
                ].map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center gap-2 rounded-lg bg-[#333333] border border-white/[0.14] px-3 py-2"
                  >
                    <span className="shrink-0">{p.logo}</span>
                    <span
                      className="text-xs text-white/90"
                      style={{ fontFamily: MONO_FONT }}
                    >
                      {p.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassArchGroup>

        <SummaryCardsGrid items={SUMMARIES} visible={visible} baseDelay={240} />
      </div>
    </section>
  );
}
