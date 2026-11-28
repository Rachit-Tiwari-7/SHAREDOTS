"use client";

import { Check, Share2 } from "lucide-react";
import React, { useEffect, useState } from "react";
import { buildSectionSharePath, type DocsNavKind } from "./docsSectionMeta";

interface SectionAnchorHeadingProps {
  id: string;
  nav: DocsNavKind;
  shareTitle: string;
  as?: "h2" | "h3";
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Scroll cleanly to `?section=` or `#hash` on panel mount so shared deep links open right at the target section.
 */
export function useSectionDeepLink() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hashId = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : "";
    const sectionId = params.get("section") || hashId;
    if (!sectionId) return;

    const timer = window.setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      target.classList.add("ring-2", "ring-[#B9F046]", "rounded-xl", "transition-shadow");
      window.setTimeout(() => {
        target.classList.remove("ring-2", "ring-[#B9F046]", "rounded-xl", "transition-shadow");
      }, 1800);
    }, 80);

    return () => window.clearTimeout(timer);
  }, []);
}

/**
 * Clean heading with hidden-at-rest right-side `🔗 [Copy]` pill revealed only on hover or heading click/tap.
 */
export function SectionAnchorHeading({
  id,
  nav,
  shareTitle,
  as = "h2",
  icon,
  className,
  children,
}: SectionAnchorHeadingProps) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const handleCopyLink = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const path = buildSectionSharePath(nav, id);
    const fullUrl = `${origin}${path}`;

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", path);
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      void navigator.clipboard?.writeText(fullUrl);
    }

    setCopied(true);
    setRevealed(true);
    window.setTimeout(() => {
      setCopied(false);
    }, 1600);
  };

  const Tag = as;
  const headingCls =
    className ??
    (as === "h3"
      ? "text-sm font-extrabold text-[#101828]"
      : "text-base font-extrabold tracking-tight text-[#101828]");

  const isVisible = revealed || copied;

  return (
    <div
      onMouseLeave={() => setRevealed(false)}
      className="group inline-flex max-w-full flex-wrap items-center gap-2 min-w-0"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => setRevealed((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setRevealed((v) => !v);
          }
        }}
        className="inline-flex min-w-0 items-center gap-2 cursor-pointer select-text"
      >
        {icon && <span className="shrink-0 flex items-center">{icon}</span>}
        <Tag className={`${headingCls} min-w-0`}>{children}</Tag>
      </div>

      <button
        type="button"
        onClick={handleCopyLink}
        title={copied ? "Section link copied" : `Copy link to "${shareTitle}"`}
        aria-label={`Copy link to ${shareTitle}`}
        className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity duration-150 ${
          isVisible
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto"
        }`}
      >
        <Share2 className={`h-3.5 w-3.5 ${copied ? "text-emerald-600" : "text-[#1E293B]"}`} />
        <span
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
            copied
              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
              : "border-[#D0DCE8] bg-[#E6F1FA] text-[#1E293B] hover:border-[#94A3B8] hover:bg-[#DCEAF7]"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              <span>Copied</span>
            </>
          ) : (
            <span>Copy</span>
          )}
        </span>
      </button>
    </div>
  );
}
