"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  FolderGit2,
  Monitor,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { DOWNLOAD_ASSETS } from "@/lib/siteConfig";

const MONO_FONT = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

function WindowsLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 12.5h8V21l-8-1.15V12.5zm0-1h8V3L3 4.15V11.5zm9 1h9V22l-9-1.29V12.5zm0-1h9V2l-9 1.29V11.5z" />
    </svg>
  );
}

function AndroidLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zM3.5 8C2.67 8 2 8.67 2 9.5v7c0 .83.67 1.5 1.5 1.5S5 17.33 5 16.5v-7C5 8.67 4.33 8 3.5 8zm17 0c-.83 0-1.5.67-1.5 1.5v7c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zm-4.97-5.84l1.3-1.3c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.48 1.48C13.85 1.23 12.95 1 12 1c-.96 0-1.86.23-2.66.63L7.85.15c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.31 1.31C6.97 3.26 6 5.01 6 7h12c0-1.99-.97-3.75-2.47-4.84zM10 5H9V4h1v1zm5 0h-1V4h1v1z" />
    </svg>
  );
}

interface BinaryTarget {
  os: "windows" | "android";
  recommended?: boolean;
  platformTitle: string;
  subtitle: string;
  fileName: string;
  fileSize: string;
  locationPath: string;
  href: string;
  downloadName: string;
  buttonLabel: string;
  requirement: string;
  secondaryLink?: {
    href: string;
    downloadName: string;
    label: string;
  };
}

interface EditionBlock {
  id: string;
  eyebrow: string;
  title: string;
  offerBadge: string;
  priceLabel: string;
  priceNote: string;
  summary: string;
  features: string[];
  variant: "standard" | "pro";
  targets: [BinaryTarget, BinaryTarget];
  maintainer: {
    name: string;
    avatarSrc: string;
    scopeLabel: string;
  };
}

const EDITIONS: EditionBlock[] = [
  {
    id: "standard",
    eyebrow: "Standard Edition",
    title: "Remote-Dots",
    offerBadge: "Free Forever",
    priceLabel: "$0",
    priceNote: "Classic P2P desktop & mobile",
    summary:
      "Fast 60fps remote desktop screen sharing with hardware video encoding and precision trackpad/touch gestures.",
    features: [
      "60fps P2P streaming (NVENC / AMF / QSV)",
      "Trackpad & direct touch with pinch-to-zoom",
      "Unattended Windows service for UAC & lock screen",
    ],
    variant: "standard",
    targets: [
      {
        os: "windows",
        platformTitle: "Windows",
        subtitle: "Installer (.exe) · x64",
        fileName: "Remote-Dots-Setup.exe",
        fileSize: "31.4 MiB",
        locationPath: "/downloads/Remote-Dots-Setup.exe",
        href: DOWNLOAD_ASSETS.windowsInstaller,
        downloadName: "Remote-Dots-Setup.exe",
        buttonLabel: "Download .exe",
        requirement: "Windows 10/11 · Installs Start Service",
      },
      {
        os: "android",
        platformTitle: "Android",
        subtitle: "Package (.apk) · arm64-v8a",
        fileName: "sharedots-remote-android.apk",
        fileSize: "28.4 MiB",
        locationPath: "/downloads/sharedots-remote-android.apk",
        href: DOWNLOAD_ASSETS.androidApk,
        downloadName: "sharedots-remote-android.apk",
        buttonLabel: "Download .apk",
        requirement: "Android 8.0+ · MPIN & Biometric lock",
      },
    ],
    maintainer: {
      name: "Rachit Tiwari",
      avatarSrc: "/images/contributors/rachit-tiwari.png",
      scopeLabel: "Standard · .exe & .apk",
    },
  },
  {
    id: "pro-ai",
    eyebrow: "Pro Edition · Launch Offer",
    title: "RemoteDots AI",
    offerBadge: "Free for Limited Time",
    priceLabel: "$0",
    priceNote: "Pro AI capabilities unlocked free",
    summary:
      "Autonomous AI workstation control by voice or text, CLI subscription proxy (ChatGPT Plus, Claude, Gemini), and joystick mode.",
    features: [
      "Autonomous CLI, OmniParser vision & Chrome agent",
      "CLI Proxy for ChatGPT Plus, Claude & Gemini logins",
      "PIN-locked Away Mode & landscape virtual joystick",
    ],
    variant: "pro",
    targets: [
      {
        os: "windows",
        recommended: true,
        platformTitle: "Windows AI Host",
        subtitle: "Beta (.exe) · x64",
        fileName: "RemoteDots-AI-Desktop-Beta-Setup.exe",
        fileSize: "47.1 MiB",
        locationPath: "/downloads/RemoteDots-AI-Desktop-Beta-Setup.exe",
        href: DOWNLOAD_ASSETS.aiWindowsBetaInstaller,
        downloadName: "RemoteDots-AI-Desktop-Beta-Setup.exe",
        buttonLabel: "Download Beta .exe",
        requirement: "Windows 10/11 · QR Pair + CLI Proxy",
        secondaryLink: {
          href: DOWNLOAD_ASSETS.aiWindowsStableInstaller,
          downloadName: "RemoteDots-AI-Desktop-Setup.exe",
          label: "Stable build (47.0 MiB)",
        },
      },
      {
        os: "android",
        platformTitle: "Android AI App",
        subtitle: "Universal (.apk) · 4-ABI",
        fileName: "remotedots-ai-mobile.apk",
        fileSize: "164.4 MiB",
        locationPath: "/downloads/remotedots-ai-mobile.apk",
        href: DOWNLOAD_ASSETS.aiAndroidApk,
        downloadName: "remotedots-ai-mobile.apk",
        buttonLabel: "Download AI .apk",
        requirement: "Android 8.0+ · Voice + Joystick UI",
      },
    ],
    maintainer: {
      name: "Mausam Kar",
      avatarSrc: "/images/contributors/mausam-kar.jpg",
      scopeLabel: "Pro AI · .exe & .apk",
    },
  },
];

function PlatformTile({
  target,
  isPro,
}: {
  target: BinaryTarget;
  isPro: boolean;
}) {
  const isWin = target.os === "windows";
  const ctaClass = isPro
    ? isWin
      ? "bg-[#CF9FFF] hover:bg-[#BE84FF] text-[#160A2B] border-[#A855F7] shadow-xs"
      : "bg-white hover:bg-[#CF9FFF] text-[#160A2B] border-[#B47BFF]"
    : isWin
      ? "bg-slate-900 hover:bg-slate-800 text-white border-slate-900"
      : "bg-white hover:bg-slate-100 text-slate-900 border-slate-300";

  return (
    <div className="relative flex flex-col justify-between p-6">
      {target.recommended && (
        <span
          className="absolute top-4 right-4 rounded-full bg-[#CF9FFF] border border-[#A855F7] px-2.5 py-0.5 text-[11px] font-medium text-[#160A2B]"
          style={{ fontFamily: MONO_FONT }}
        >
          Recommended
        </span>
      )}

      <div>
        <div
          className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
            isWin
              ? "bg-sky-50 border-sky-200 text-[#0078D4]"
              : "bg-emerald-50 border-emerald-200 text-[#16A34A]"
          }`}
        >
          {isWin ? <WindowsLogo /> : <AndroidLogo />}
        </div>

        <h4 className="text-lg font-medium text-slate-900 mb-0.5">
          {target.platformTitle}
        </h4>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className="text-xs text-slate-500 truncate"
            style={{ fontFamily: MONO_FONT }}
          >
            {target.subtitle}
          </span>
          <span
            className="shrink-0 text-xs font-medium text-slate-700"
            style={{ fontFamily: MONO_FONT }}
          >
            {target.fileSize}
          </span>
        </div>

        <div
          className="mb-5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 truncate"
          style={{ fontFamily: MONO_FONT }}
          title={target.locationPath}
        >
          {target.locationPath}
        </div>
      </div>

      <div>
        <a
          href={target.href}
          download={target.downloadName}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.06em] transition-colors ${ctaClass}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{target.buttonLabel}</span>
        </a>

        <div className="mt-2.5 min-h-[20px] text-center">
          {target.secondaryLink ? (
            <a
              href={target.secondaryLink.href}
              download={target.secondaryLink.downloadName}
              className="inline-block text-[11px] font-medium text-[#5B21B6] hover:text-[#160A2B] transition-colors underline underline-offset-4 decoration-[#A855F7]/60"
              style={{ fontFamily: MONO_FONT }}
            >
              {target.secondaryLink.label}
            </a>
          ) : (
            <span className="inline-block text-[11px] text-transparent select-none">
              spacer
            </span>
          )}
        </div>

        <p
          className="text-[11px] text-slate-500 pt-1 text-center sm:text-left"
          style={{ fontFamily: MONO_FONT }}
        >
          {target.requirement}
        </p>
      </div>
    </div>
  );
}

export default function DownloadSection() {
  return (
    <section
      id="download"
      aria-label="Download Remote-Dots and RemoteDots AI"
      className="relative w-full scroll-mt-24 pt-24 pb-24 px-6 md:px-10 bg-white text-slate-900 border-t border-slate-200"
      style={{
        fontFamily: "'Times New Roman', Times, serif",
      }}
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B47BFF] bg-[#CF9FFF] px-4 py-1.5 mb-4">
            <span className="h-2 w-2 rounded-full bg-[#160A2B]" />
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#160A2B]"
              style={{ fontFamily: MONO_FONT }}
            >
              Desktop &amp; Mobile Releases
            </span>
          </div>

          <h2 className="text-3xl md:text-5xl font-medium tracking-[-0.02em] text-slate-950 mb-4">
            Download Remote-Dots
          </h2>
          <p className="text-base md:text-lg text-slate-600 leading-relaxed">
            Pick classic 60fps screen sharing with{" "}
            <span className="font-medium text-slate-900">Remote-Dots</span>, or
            get{" "}
            <span className="font-medium text-[#5B21B6]">RemoteDots AI Pro</span>{" "}
            free during our launch offer.
          </p>
        </div>

        {/* Two Edition Containers side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {EDITIONS.map((edition) => {
            const isPro = edition.variant === "pro";

            return (
              <div
                key={edition.id}
                className={`rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition-shadow ${
                  isPro
                    ? "border-[#A855F7] shadow-[0_14px_38px_-14px_rgba(168,85,247,0.32)]"
                    : "border-slate-200 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.08)]"
                }`}
              >
                {/* Top Summary Band — solid clean #CF9FFF for Pro, clean light neutral for Standard */}
                <div
                  className={`p-6 md:p-7 border-b ${
                    isPro
                      ? "bg-[#CF9FFF] text-[#160A2B] border-[#B47BFF]"
                      : "bg-slate-50 text-slate-900 border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span
                      className={`text-[11px] font-medium uppercase tracking-wider px-2.5 py-1 rounded-md border ${
                        isPro
                          ? "bg-white/75 text-[#160A2B] border-[#A855F7]/60"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                      style={{ fontFamily: MONO_FONT }}
                    >
                      {edition.eyebrow}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full ${
                        isPro
                          ? "bg-[#160A2B] text-[#CF9FFF]"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {isPro && <Sparkles className="w-3.5 h-3.5" />}
                      {edition.offerBadge}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 mb-1.5">
                    <h3
                      className={`text-2xl md:text-3xl font-medium tracking-tight ${
                        isPro ? "text-[#160A2B]" : "text-slate-950"
                      }`}
                    >
                      {edition.title}
                    </h3>
                    <div className="shrink-0 text-right">
                      <span
                        className={`text-2xl font-semibold ${
                          isPro ? "text-[#160A2B]" : "text-slate-950"
                        }`}
                      >
                        {edition.priceLabel}
                      </span>
                      {isPro && (
                        <span className="ml-1.5 text-xs text-[#160A2B]/65 line-through">
                          Pro
                        </span>
                      )}
                    </div>
                  </div>
                  <p
                    className={`text-xs mb-3 ${
                      isPro ? "text-[#160A2B]/80" : "text-slate-500"
                    }`}
                  >
                    {edition.priceNote}
                  </p>
                  <p
                    className={`text-sm leading-relaxed mb-4 ${
                      isPro ? "text-[#160A2B]/90" : "text-slate-600"
                    }`}
                  >
                    {edition.summary}
                  </p>

                  <ul className="space-y-2">
                    {edition.features.map((feat) => (
                      <li
                        key={feat}
                        className={`flex items-start gap-2 text-xs md:text-[13px] ${
                          isPro ? "text-[#160A2B]" : "text-slate-700"
                        }`}
                      >
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isPro ? "text-[#3B0764]" : "text-slate-500"
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Divided 2-Column Binary Grid (.exe | .apk) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 flex-1 bg-white">
                  {edition.targets.map((target) => (
                    <PlatformTile
                      key={target.fileName}
                      target={target}
                      isPro={isPro}
                    />
                  ))}
                </div>

                {/* Compact Release Maintainer Footer Strip */}
                <div
                  className={`flex items-center justify-between gap-3 px-6 py-3.5 border-t ${
                    isPro
                      ? "bg-[#CF9FFF] text-[#160A2B] border-[#B47BFF]"
                      : "bg-slate-50/90 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-10 w-10 shrink-0 rounded-full overflow-hidden border shadow-xs ${
                        isPro ? "border-[#160A2B]/30 bg-white" : "border-slate-300"
                      }`}
                    >
                      <img
                        src={edition.maintainer.avatarSrc}
                        alt={edition.maintainer.name}
                        className="h-full w-full object-cover object-top"
                        loading="lazy"
                      />
                    </div>
                    <p
                      className={`text-xs leading-snug truncate ${
                        isPro ? "text-[#160A2B]/85" : "text-slate-600"
                      }`}
                    >
                      Last built &amp; compiled by{" "}
                      <strong
                        className={`font-semibold ${
                          isPro ? "text-[#160A2B]" : "text-slate-900"
                        }`}
                      >
                        {edition.maintainer.name}
                      </strong>
                    </p>
                  </div>

                  <span
                    className={`hidden sm:inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
                      isPro
                        ? "bg-white/75 text-[#160A2B] border-[#A855F7]/60"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                    style={{ fontFamily: MONO_FONT }}
                  >
                    {edition.maintainer.scopeLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Workspace Mirrors Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 mb-6 shadow-[0_6px_20px_-12px_rgba(15,23,42,0.06)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <FolderGit2 className="w-4 h-4 text-[#7C3AED] shrink-0" />
              <span>
                <strong className="font-medium text-slate-950">
                  Verified source &amp; release mirrors
                </strong>{" "}
                <span className="text-slate-500">
                  &mdash; all installers built directly from workspace packages
                </span>
              </span>
            </div>

            <div
              className="flex flex-wrap items-center gap-2 text-xs"
              style={{ fontFamily: MONO_FONT }}
            >
              <code className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-slate-700">
                services/rustdesk (AGPL-3.0)
              </code>
              <code className="rounded-md bg-[#CF9FFF] border border-[#A855F7] px-2.5 py-1 text-[#160A2B] font-medium">
                services/remotedots-ai (MIT)
              </code>
              <code className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-slate-700">
                compiled_apps/
              </code>
            </div>
          </div>
        </div>

        {/* 3 Bottom Role Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 mb-3">
              <Monitor className="w-4 h-4 text-[#0078D4]" />
              <span
                className="text-[11px] font-medium uppercase tracking-wider text-slate-500"
                style={{ fontFamily: MONO_FONT }}
              >
                Desktop Host (.exe)
              </span>
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1.5">
              Unattended PC Control
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Run Remote-Dots for classic 60fps screen sharing or RemoteDots AI
              Desktop for voice automation, CLI Proxy, and Away Mode.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="w-4 h-4 text-[#16A34A]" />
              <span
                className="text-[11px] font-medium uppercase tracking-wider text-slate-500"
                style={{ fontFamily: MONO_FONT }}
              >
                Mobile Client (.apk)
              </span>
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1.5">
              Biometric Mobile Commander
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pair quickly via Device ID or QR scan with biometric lock, adaptive
              portrait/landscape layouts, and joystick navigation.
            </p>
          </div>

          <div className="rounded-2xl border border-[#A855F7] bg-[#CF9FFF] text-[#160A2B] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-[#160A2B]" />
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#160A2B]/80"
                  style={{ fontFamily: MONO_FONT }}
                >
                  Architecture &amp; Docs
                </span>
              </div>
              <h3 className="text-lg font-medium text-[#160A2B] mb-1.5">
                Explore Every Feature
              </h3>
              <p className="text-sm text-[#160A2B]/90 leading-relaxed mb-4">
                See the interactive animated explainer, connectivity tunnels, 33
                agent tools, skills, security, and use cases.
              </p>
            </div>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#160A2B] hover:text-[#3B0764] transition-colors underline underline-offset-4 decoration-[#160A2B]/50"
            >
              <span>See how RemoteDots AI works</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
