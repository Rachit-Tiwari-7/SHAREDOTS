"use client";

import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { EXTERNAL_ROUTES } from "@/lib/routes";
import { SITE_META } from "@/lib/siteConfig";

interface GitHubStarsButtonProps {
  variant?: "navbar" | "drawer";
  className?: string;
}

export function GitHubStarsButton({
  variant = "navbar",
  className = "",
}: GitHubStarsButtonProps) {
  const [stars, setStars] = useState<number>(SITE_META.githubStars);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch(EXTERNAL_ROUTES.githubStarsApi, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stargazers_count?: unknown } | null) => {
        if (!active || !data) return;
        const count = Number(data.stargazers_count);
        if (Number.isFinite(count) && count >= SITE_META.githubStars) {
          setStars(count);
        }
      })
      .catch(() => {
        // Keep baseline 2 stars offline or when GitHub API rate-limits
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (variant === "drawer") {
    return (
      <a
        href={EXTERNAL_ROUTES.githubRepo}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Star Sharedots on GitHub (${stars} stars)`}
        className={`mobile-nav-top-link ${className}`}
      >
        <span className="inline-flex items-center gap-2.5">
          <GitHubMark className="h-4 w-4 text-white" />
          <span>GitHub</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-xs font-medium tabular-nums text-white/90">
          <Star className="h-3 w-3 fill-[#FBBF24] text-[#FBBF24]" />
          <span>{stars}</span>
        </span>
      </a>
    );
  }

  return (
    <a
      href={EXTERNAL_ROUTES.githubRepo}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Star Sharedots on GitHub (${stars} stars)`}
      className={`navbar-github-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 sm:px-3 text-xs font-medium text-white/90 transition-all hover:border-white/30 hover:bg-white/[0.12] hover:text-white ${className}`}
    >
      <GitHubMark className="h-4 w-4 shrink-0 text-white" />
      <span className="hidden xl:inline text-white/85">GitHub</span>
      <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
      <span className="inline-flex items-center gap-1 tabular-nums text-white">
        <Star className="h-3 w-3 fill-[#FBBF24] text-[#FBBF24]" />
        <span>{stars}</span>
      </span>
    </a>
  );
}

function GitHubMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}
