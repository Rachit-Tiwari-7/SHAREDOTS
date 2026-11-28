import type { Metadata } from "next";
import { Suspense } from "react";
import "../galaxy.css";
import { AuthProvider } from "@/context/auth-provider";
import { DashboardShell } from "@/features/dashboard";
import { resolveDocsSeoMetadata } from "@/features/help/docsSectionMeta";
import { SITE_META, getSiteUrl } from "@/lib/siteConfig";

interface DashboardPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

export function generateMetadata({ searchParams }: DashboardPageProps): Metadata {
  const nav = typeof searchParams?.nav === "string" ? searchParams.nav : null;
  const section = typeof searchParams?.section === "string" ? searchParams.section : null;
  const resolved = resolveDocsSeoMetadata(nav, section);
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}${resolved.canonicalPath}`;

  // Per-section dynamic OG image — falls back to the static preview for non-docs pages
  const ogImageUrl = resolved.section
    ? `${siteUrl}/api/og?section=${encodeURIComponent(resolved.section.id)}`
    : `${siteUrl}${SITE_META.ogImagePath}`;

  if (resolved.isPublicDocs) {
    return {
      title: resolved.title,
      description: resolved.description,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: resolved.title,
        description: resolved.description,
        type: "article",
        url: canonicalUrl,
        siteName: SITE_META.name,
        images: [{ url: ogImageUrl, width: 1200, height: 630, alt: resolved.title }],
      },
      twitter: {
        card: "summary_large_image",
        title: resolved.title,
        description: resolved.description,
        images: [ogImageUrl],
      },
      robots: {
        index: true,
        follow: true,
      },
    };
  }

  return {
    title: resolved.title,
    description: resolved.description,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function DashboardPage() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-[#ECEEF2] text-xs font-mono text-[#64748B]">
            Loading Sharedots Control Plane...
          </div>
        }
      >
        <DashboardShell />
      </Suspense>
    </AuthProvider>
  );
}
