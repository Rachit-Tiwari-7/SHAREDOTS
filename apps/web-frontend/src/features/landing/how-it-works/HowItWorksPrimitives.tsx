"use client";

import React, { useEffect, useRef, useState } from "react";
import { FadeUp, MONO_FONT } from "../download/RemoteDotsAIHowItWorks";

export { FadeUp, MONO_FONT };

/** Reveal section children once scrolled into view (or immediately with reduced motion). */
export function useRevealOnView() {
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

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.06 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export function SectionHeading({
  tag,
  title,
  subtitle,
  visible,
}: {
  tag: string;
  title: string;
  subtitle: string;
  visible: boolean;
}) {
  return (
    <div className="mb-12 text-center">
      <FadeUp visible={visible} delay={0}>
        <div className="tag-label justify-center mb-4">
          <span className="tag-indicator" />
          <span className="tag-text">{tag}</span>
        </div>
        <h2 className="text-3xl md:text-5xl font-medium tracking-[-0.02em] text-white mb-4">
          {title}
        </h2>
      </FadeUp>
      <FadeUp visible={visible} delay={50}>
        <p className="mx-auto max-w-2xl text-base md:text-lg leading-relaxed text-white/65">
          {subtitle}
        </p>
      </FadeUp>
    </div>
  );
}

export function GlassArchGroup({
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
    <FadeUp visible={visible} delay={delay} className={className}>
      <div className="relative rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/40 to-transparent"
        />
        {children}
      </div>
    </FadeUp>
  );
}

export function CardTitleBar({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="-mx-6 -mt-6 mb-1 flex items-center justify-between gap-2 px-6 py-3 bg-[#333333] border-b border-white/[0.12]">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-[#A78BFA] shrink-0" />
        <span className="text-xs font-medium uppercase tracking-[0.08em] text-white/95">
          {label}
        </span>
      </div>
      <span className="text-xs text-white/75" style={{ fontFamily: MONO_FONT }}>
        {sub}
      </span>
    </div>
  );
}

export interface SummaryCardItem {
  icon: React.ReactNode;
  category: string;
  title: string;
  desc: string;
}

export function SummaryCardsGrid({
  items,
  visible,
  baseDelay = 300,
  cols = 3,
}: {
  items: SummaryCardItem[];
  visible: boolean;
  baseDelay?: number;
  cols?: 3 | 4;
}) {
  const gridCols =
    cols === 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : "grid-cols-1 lg:grid-cols-3";

  return (
    <div className={`grid ${gridCols} gap-5`}>
      {items.map((item, i) => (
        <FadeUp key={item.title} visible={visible} delay={baseDelay + i * 70}>
          <div className="h-full rounded-2xl border border-white/[0.12] bg-[#030305] overflow-hidden p-6 hover:border-[#8B5CF6]/45 transition-colors">
            <div className="-mx-6 -mt-6 mb-4 flex items-center gap-2 px-6 py-3 bg-[#333333] border-b border-white/[0.12]">
              <span className="text-[#DDD6FE]">{item.icon}</span>
              <span
                className="text-[11px] font-medium tracking-wider uppercase text-white/85"
                style={{ fontFamily: MONO_FONT }}
              >
                {item.category}
              </span>
            </div>
            <h3 className="text-lg font-medium leading-snug text-white mb-2">
              {item.title}
            </h3>
            <p className="text-sm leading-relaxed text-white/65">{item.desc}</p>
          </div>
        </FadeUp>
      ))}
    </div>
  );
}
