"use client";

import React from "react";
import { Download, Monitor, Smartphone, ShieldCheck, MousePointerClick } from "lucide-react";
import { DOWNLOAD_ASSETS } from "@/lib/siteConfig";

export default function DownloadSection() {
  return (
    <section
      id="download"
      aria-label="Download Sharedots Remote Desktop"
      className="relative w-full py-24 px-6 md:px-12 bg-black text-white border-t border-white/10"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-medium bg-[#034963]/50 text-[#7dd3fc] border border-[#7dd3fc]/30 mb-4">
            Cross-Platform Remote Desktop
          </span>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
            Download Remote-Dots
          </h2>
          <p className="text-white/70 text-base md:text-lg">
            High-bitrate, 60fps P2P remote desktop built on RustDesk. Control your Windows
            workstation from Android with hardware-accelerated streaming and touch/trackpad support.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Windows Desktop (.exe) */}
          <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-8 flex flex-col justify-between hover:border-[#7dd3fc]/40 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-[#034963] border border-[#7dd3fc]/30 flex items-center justify-center text-[#7dd3fc]">
                  <Monitor className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-white/10 text-white/80">
                  Windows 10/11 (x64)
                </span>
              </div>

              <h3 className="text-2xl font-semibold text-white mb-2">
                Remote-Dots Desktop (.exe)
              </h3>
              <p className="text-white/65 text-sm leading-relaxed mb-6">
                Hardware-accelerated Windows host &amp; viewer (NVENC / AMF / QSV) with unattended
                startup service.
              </p>

              <div className="rounded-xl bg-black/50 border border-white/10 p-4 mb-6 space-y-2 text-xs text-white/75">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#7dd3fc] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">1-Click Installer &amp; Auto-Start:</strong> Run{" "}
                    <code className="text-[#7dd3fc]">Remote-Dots-Setup.exe</code> to install cleanly
                    with Start Menu &amp; Desktop shortcuts, then enable{" "}
                    <strong className="text-white">Start Service</strong> to register the
                    background Windows service (<code className="text-[#7dd3fc]">Remote-Dots Service</code>).
                  </span>
                </div>
                <div className="text-white/50 pl-6">
                  1. Run <code className="text-white/70">Remote-Dots-Setup.exe</code> &rarr; launches Remote-Dots automatically.
                  <br />
                  2. Copy your Device ID &amp; password; keep the service enabled for lock-screen &amp; UAC access.
                </div>
              </div>
            </div>

            <a
              href={DOWNLOAD_ASSETS.windowsInstaller}
              download="Remote-Dots-Setup.exe"
              className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 px-5 rounded-xl font-semibold text-sm bg-[#034963] hover:bg-[#045b7c] text-white border border-[#7dd3fc]/40 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Windows Installer (.exe)
            </a>
          </div>

          {/* Android Client (.apk) */}
          <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-8 flex flex-col justify-between hover:border-[#7dd3fc]/40 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-[#034963] border border-[#7dd3fc]/30 flex items-center justify-center text-[#7dd3fc]">
                  <Smartphone className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-white/10 text-white/80">
                  Android 8.0+ (APK)
                </span>
              </div>

              <h3 className="text-2xl font-semibold text-white mb-2">
                Remote-Dots Mobile (.apk)
              </h3>
              <p className="text-white/65 text-sm leading-relaxed mb-6">
                Connect from anywhere with precision virtual trackpad gestures, MPIN + biometric
                app lock, and smooth 60fps MediaCodec decoding.
              </p>

              <div className="rounded-xl bg-black/50 border border-white/10 p-4 mb-6 space-y-2 text-xs text-white/75">
                <div className="flex items-start gap-2">
                  <MousePointerClick className="w-4 h-4 text-[#7dd3fc] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Setup &amp; Controls:</strong> Install the{" "}
                    <code className="text-[#7dd3fc]">.apk</code>, enter your host Device ID &amp;
                    PIN, and toggle between <strong className="text-white">Trackpad</strong> and{" "}
                    <strong className="text-white">Touch</strong> modes.
                  </span>
                </div>
                <div className="text-white/50 pl-6">
                  • Single-finger drag: move cursor &bull; Two-finger pinch: zoom
                  <br />
                  • Tap: left click &bull; Two-finger tap: right click
                </div>
              </div>
            </div>

            <a
              href={DOWNLOAD_ASSETS.androidApk}
              download="sharedots-remote-android.apk"
              className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 px-5 rounded-xl font-semibold text-sm bg-white/10 hover:bg-white/15 text-white border border-white/20 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Android (.apk)
            </a>
          </div>
        </div>

        <p className="text-center text-xs text-white/45 mt-8">
          Remote-Dots is built on RustDesk and licensed under{" "}
          <span className="text-white/70 font-medium">AGPL-3.0</span>. Modified source code is
          available in <code className="text-white/60">services/rustdesk</code>.
        </p>
      </div>
    </section>
  );
}
