"use client";

import { Check, Link2, Share2 } from "lucide-react";
import React, { useEffect, useState } from "react";
import {
  buildSectionSharePath,
  buildWhatsAppShareUrl,
  type DocsNavKind,
} from "./docsSectionMeta";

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
 * Editorial heading with a subtle copyable anchor link icon at the start and a Share/WhatsApp trigger.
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

  const getAbsoluteUrl = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}${buildSectionSharePath(nav, id)}`;
  };

  const handleCopyLink = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const url = getAbsoluteUrl();
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", buildSectionSharePath(nav, id));
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      void navigator.clipboard?.writeText(url);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleShare = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    const url = getAbsoluteUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      e.preventDefault();
      try {
        await navigator.share({ title: `${shareTitle} — Sharedots`, text: shareTitle, url });
      } catch {
        // User dismissed native share sheet cleanly
      }
    } else {
      // Desktop fallback updates href directly so WhatsApp Web opens cleanly
      e.currentTarget.href = buildWhatsAppShareUrl(url, `${shareTitle} — Sharedots Docs`);
    }
  };

  const Tag = as;
  const headingCls =
    className ??
    (as === "h3"
      ? "text-sm font-extrabold text-[#101828]"
      : "text-base font-extrabold tracking-tight text-[#101828]");

  return (
    <div className="group flex flex-wrap items-center gap-1.5 min-w-0">
      <button
        type="button"
        onClick={handleCopyLink}
        title={copied ? "Section link copied" : `Copy direct link to "${shareTitle}"`}
        aria-label={`Copy link to ${shareTitle}`}
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
          copied
            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
            : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#153026]/40 hover:bg-white hover:text-[#153026]"
        }`}
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
      </button>

      {icon && <span className="shrink-0 flex items-center">{icon}</span>}

      <Tag className={`${headingCls} min-w-0`}>{children}</Tag>

      <a
        href={`#${id}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleShare}
        title={`Share "${shareTitle}" on WhatsApp / Apps`}
        aria-label={`Share ${shareTitle}`}
        className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold text-[#64748B] opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 hover:bg-[#F1F5F9] hover:text-[#153026] transition-all shrink-0"
      >
        <Share2 className="h-3 w-3" />
        <span className="hidden sm:inline">{copied ? "Copied!" : "Share"}</span>
      </a>

      {copied && (
        <span className="sm:hidden rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 shrink-0">
          Copied!
        </span>
      )}
    </div>
  );
}
