"use client";

import React from "react";
import {
  Fingerprint,
  Globe,
  KeyRound,
  Lock,
  Radio,
  RefreshCw,
  Shield,
  Wifi,
} from "lucide-react";
import {
  CardTitleBar,
  GlassArchGroup,
  MONO_FONT,
  SectionHeading,
  SummaryCardsGrid,
  type SummaryCardItem,
  useRevealOnView,
} from "./HowItWorksPrimitives";

interface PathDetail {
  label: string;
  detail: string;
}

function PathCard({
  label,
  sub,
  icon,
  title,
  subtitle,
  specs,
  footer,
}: {
  label: string;
  sub: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  specs: PathDetail[];
  footer: string;
}) {
  return (
    <div className="flex flex-col gap-4 p-6">
      <CardTitleBar label={label} sub={sub} />

      <div className="flex items-center gap-3 rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5">
        <span className="text-[#A78BFA] shrink-0">{icon}</span>
        <div>
          <p className="text-sm font-medium text-white">{title}</p>
          <p className="text-xs text-white/60 mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {specs.map((s) => (
          <div
            key={s.label}
            className="flex items-center gap-3 rounded-lg bg-[#09090d] border border-white/[0.08] px-3 py-2"
          >
            <span
              className="shrink-0 w-20 text-[11px] text-[#C4B5FD]"
              style={{ fontFamily: MONO_FONT }}
            >
              {s.label}
            </span>
            <span className="text-xs text-white/80">{s.detail}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 mt-auto pt-1">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span className="text-xs text-white/55">{footer}</span>
      </div>
    </div>
  );
}

function P2PCard() {
  const steps = [
    "Scan QR code",
    "Verify with Face ID / fingerprint",
    "Establish encrypted DTLS channel",
    "Start sending commands",
  ];

  return (
    <div className="flex flex-col gap-4 p-6">
      <CardTitleBar label="Peer-to-Peer" sub="Direct · Encrypted" />
      <p className="text-sm text-white/70 leading-relaxed">
        Once a signaling path is found, a direct WebRTC connection links your phone
        and desktop with zero relay bottlenecks.
      </p>

      <div className="flex flex-col gap-2">
        {steps.map((step, i) => (
          <div
            key={step}
            className="flex items-center gap-3 rounded-lg bg-[#09090d] border border-white/[0.08] px-3 py-2"
          >
            <span
              className="shrink-0 flex items-center justify-center h-6 w-6 rounded-full bg-[#7C3AED]/25 border border-[#8B5CF6]/40 text-xs font-medium text-[#DDD6FE]"
              style={{ fontFamily: MONO_FONT }}
            >
              {i + 1}
            </span>
            <span className="text-sm text-white/85">{step}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 mt-auto">
        <div className="rounded-lg bg-[#09090d] border border-white/[0.08] px-3 py-2.5 text-center">
          <span
            className="block text-sm font-semibold text-white"
            style={{ fontFamily: MONO_FONT }}
          >
            30s
          </span>
          <span className="block text-xs text-white/55 mt-0.5">
            Keepalive interval
          </span>
        </div>
        <div className="rounded-lg bg-[#09090d] border border-white/[0.08] px-3 py-2.5 text-center">
          <span
            className="block text-sm font-semibold text-white"
            style={{ fontFamily: MONO_FONT }}
          >
            5x
          </span>
          <span className="block text-xs text-white/55 mt-0.5">
            Auto-reconnect retries
          </span>
        </div>
      </div>
    </div>
  );
}

function PairingCard() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <CardTitleBar label="Pairing" sub="QR Code · Biometric" />
      <p className="text-sm text-white/70 leading-relaxed">
        Two pairing modes to match your session — quick temporary handoffs or
        persistent daily setups.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#09090d] border border-white/[0.08] p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span
              className="text-xs font-medium uppercase text-amber-300"
              style={{ fontFamily: MONO_FONT }}
            >
              Quick Session
            </span>
          </div>
          <p className="text-xs text-white/80 leading-relaxed">
            Expires after 4 hours or when you disconnect.
          </p>
          <p className="text-xs text-white/50 mt-2">No credentials persisted</p>
        </div>

        <div className="rounded-xl bg-[#09090d] border border-white/[0.08] p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span
              className="text-xs font-medium uppercase text-emerald-300"
              style={{ fontFamily: MONO_FONT }}
            >
              Persistent
            </span>
          </div>
          <p className="text-xs text-white/80 leading-relaxed">
            Stays active for 30 days with smart auto-reconnect.
          </p>
          <p className="text-xs text-white/50 mt-2">Hardware enclave stored</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {[
          { icon: <Lock className="w-3.5 h-3.5" />, text: "End-to-end encrypted with DTLS" },
          { icon: <Fingerprint className="w-3.5 h-3.5" />, text: "Biometric verification on every pair" },
          { icon: <RefreshCw className="w-3.5 h-3.5" />, text: "Old tokens auto-revoked on re-pair" },
        ].map((item) => (
          <div
            key={item.text}
            className="flex items-center gap-2.5 rounded-lg bg-[#09090d] border border-white/[0.08] px-3 py-2"
          >
            <span className="text-[#A78BFA] shrink-0">{item.icon}</span>
            <span className="text-xs text-white/80">{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Radio className="w-4 h-4" />,
    category: "CONNECTIVITY",
    title: "Automatic Path Discovery",
    desc: "RemoteDots AI tries Direct LAN first and falls back smoothly to Tailscale or Cloudflare Tunnel, reconnecting with smart backoff if networks switch.",
  },
  {
    icon: <Shield className="w-4 h-4" />,
    category: "ENCRYPTION",
    title: "End-to-End Encrypted",
    desc: "All commands and 60fps desktop frames flow peer-to-peer over DTLS verified with certificate fingerprints — nothing stored in third-party clouds.",
  },
  {
    icon: <KeyRound className="w-4 h-4" />,
    category: "AUTHENTICATION",
    title: "Flexible Pairing",
    desc: "Quick 4-hour sessions for one-off troubleshooting or persistent 30-day setups. Re-pairing automatically revokes prior device tokens.",
  },
];

export default function ConnectivitySection() {
  const { ref, visible } = useRevealOnView();

  return (
    <section
      id="connectivity"
      aria-label="Connectivity"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <SectionHeading
          tag="Zero Port Forwarding"
          title="Connectivity"
          subtitle="Three connection paths, one seamless experience — your phone always finds the fastest route to your desktop."
          visible={visible}
        />

        <div className="space-y-5 mb-6">
          <GlassArchGroup visible={visible} delay={100}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              <PathCard
                label="LAN"
                sub="Fastest · Tried First"
                icon={<Wifi className="w-5 h-5" />}
                title="Same Wi-Fi Network"
                subtitle="Direct connection, lowest latency"
                specs={[
                  { label: "Discovery", detail: "Auto-detects desktop on your LAN" },
                  { label: "Speed", detail: "Connects in under 1.5 seconds" },
                  { label: "Privacy", detail: "Traffic stays on local router" },
                ]}
                footer="Best for home & office use"
              />
              <PathCard
                label="Tailscale"
                sub="Secure · 2nd Path"
                icon={<Shield className="w-5 h-5" />}
                title="Zero-Trust VPN Mesh"
                subtitle="WireGuard-based encrypted tunnel"
                specs={[
                  { label: "Reach", detail: "Works across NAT & mobile data" },
                  { label: "Speed", detail: "Connects in under 3 seconds" },
                  { label: "Setup", detail: "Auto-detected when running" },
                ]}
                footer="Best for private mesh access"
              />
              <PathCard
                label="Cloudflare Tunnel"
                sub="Universal · 3rd Path"
                icon={<Globe className="w-5 h-5" />}
                title="Public Internet Tunnel"
                subtitle="Zero firewall or port forwarding"
                specs={[
                  { label: "Reach", detail: "Works from anywhere in the world" },
                  { label: "Speed", detail: "Connects in under 5 seconds" },
                  { label: "Security", detail: "Zero open ports on host PC" },
                ]}
                footer="Best for instant remote reach"
              />
            </div>
          </GlassArchGroup>

          <GlassArchGroup visible={visible} delay={220}>
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              <P2PCard />
              <PairingCard />
            </div>
          </GlassArchGroup>
        </div>

        <SummaryCardsGrid items={SUMMARIES} visible={visible} baseDelay={340} />
      </div>
    </section>
  );
}
