"use client";

import {
  Check,
  Copy,
  Download,
  Globe,
  Key,
  Monitor,
  QrCode,
  Server,
  Terminal,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import type { LiveWorker, RoomSummary } from "../lib/types";

interface NodeOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoom?: string;
  initialRoomId?: string;
  defaultToken?: string;
  initialToken?: string;
  coordinatorUrl?: string;
  initialCoordinator?: string;
  rooms?: RoomSummary[];
  workers?: LiveWorker[];
}

export function NodeOnboardingModal({
  isOpen,
  onClose,
  currentRoom = "room-default",
  initialRoomId,
  defaultToken = "sec_auto",
  initialToken,
  coordinatorUrl = "https://sharedots.onrender.com",
  initialCoordinator,
  rooms = [],
  workers = [],
}: NodeOnboardingModalProps) {
  const activeRoom = initialRoomId || (rooms[0]?.roomId ?? currentRoom) || "room-default";
  const activeToken = initialToken || defaultToken || "sec_auto";
  const activeCoord = initialCoordinator || coordinatorUrl || "https://sharedots.onrender.com";

  const [selectedRoomId, setSelectedRoomId] = useState(activeRoom);
  const [roomToken, setRoomToken] = useState(activeToken);
  const [osTab, setOsTab] = useState<"windows" | "linux" | "qr" | "code">("windows");
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [origin, setOrigin] = useState<string>("https://sharedots.onrender.com");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (initialRoomId) {
      setSelectedRoomId(initialRoomId);
    } else if (rooms.length > 0 && !rooms.some((r) => r.roomId === selectedRoomId)) {
      setSelectedRoomId(rooms[0]!.roomId);
    }
  }, [initialRoomId, rooms, selectedRoomId]);

  useEffect(() => {
    if (activeToken) {
      setRoomToken(activeToken);
    }
  }, [activeToken]);

  const inviteCode = useMemo(() => {
    try {
      const payload = {
        c: activeCoord,
        r: selectedRoomId,
        t: roomToken,
      };
      const b64 =
        typeof window !== "undefined"
          ? window.btoa(JSON.stringify(payload))
          : Buffer.from(JSON.stringify(payload)).toString("base64");
      return `sd_join_${b64}`;
    } catch {
      return `sd_join_${selectedRoomId}`;
    }
  }, [activeCoord, selectedRoomId, roomToken]);

  useEffect(() => {
    const joinPayloadUrl = `${origin}/?room=${selectedRoomId}&token=${roomToken}&coordinator=${encodeURIComponent(
      activeCoord,
    )}`;
    QRCode.toDataURL(joinPayloadUrl, {
      width: 256,
      margin: 2,
      color: {
        dark: "#111315",
        light: "#FFFFFF",
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error("Failed to generate QR code", err));
  }, [origin, selectedRoomId, roomToken, activeCoord]);

  const windowsScript = `irm "${origin}/api/install.ps1?coordinator=${encodeURIComponent(
    activeCoord,
  )}&room=${selectedRoomId}&token=${roomToken}" | iex`;

  const linuxScript = `curl -fsSL "${origin}/api/install.sh?coordinator=${encodeURIComponent(
    activeCoord,
  )}&room=${selectedRoomId}&token=${roomToken}" | sh`;

  const currentScript = osTab === "windows" ? windowsScript : linuxScript;

  const handleCopyScript = () => {
    void navigator.clipboard.writeText(currentScript);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 1800);
  };

  const handleCopyInviteCode = () => {
    void navigator.clipboard.writeText(inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  if (!isOpen) return null;

  const connectedNodes = workers.filter((w) => w.status !== "offline").length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0D]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#F1F5F9] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111315] text-[#B9F046]">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#101828] tracking-tight">
                Connect a Worker Node
              </h2>
              <p className="text-xs text-[#64748B]">
                Pair a workstation, laptop, or cloud VM to your mesh room in one command
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#101828] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean Toolbar Row: OS Tabs + Compact Room / Secret Pill */}
        <div className="px-6 pt-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Compact Target Room & Secret Control */}
            <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] divide-x divide-[#E2E8F0] text-xs self-start">
              <label className="flex items-center gap-2 px-3 py-1.5 cursor-pointer">
                <Globe className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                <span className="text-[11px] font-semibold text-[#64748B]">Room</span>
                {rooms.length > 0 ? (
                  <select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none cursor-pointer"
                  >
                    {rooms.map((r) => (
                      <option key={r.roomId} value={r.roomId}>
                        {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="font-mono text-xs font-bold text-[#101828]">
                    {selectedRoomId}
                  </span>
                )}
              </label>

              <label className="flex items-center gap-2 px-3 py-1.5">
                <Key className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                <span className="text-[11px] font-semibold text-[#64748B]">Secret</span>
                <input
                  type="text"
                  value={roomToken}
                  onChange={(e) => setRoomToken(e.target.value)}
                  placeholder="sec_..."
                  className="w-24 bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Clean Pro Underlined / Pill Switcher */}
          <div className="flex items-center gap-1 border-b border-[#E2E8F0]">
            {(
              [
                { id: "windows", label: "Windows", icon: Monitor },
                { id: "linux", label: "Linux / macOS", icon: Terminal },
                { id: "qr", label: "Scan QR", icon: QrCode },
                { id: "code", label: "Invite / App", icon: Download },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = osTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOsTab(tab.id)}
                  className={`relative flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? "text-[#153026]"
                      : "text-[#64748B] hover:text-[#101828]"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isActive ? "text-[#153026]" : "text-[#94A3B8]"}`} />
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[#153026] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          <div className="pb-6">
            {osTab === "windows" || osTab === "linux" ? (
              <div className="overflow-hidden rounded-xl border border-[#22262C] bg-[#0B0D10] shadow-md">
                {/* macOS Window Titlebar */}
                <div className="flex items-center justify-between border-b border-[#22262C] bg-[#16191E] px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
                      <span className="h-3 w-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
                      <span className="h-3 w-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
                      <span className="h-3 w-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-[#272B33] bg-[#0B0D10] px-2.5 py-0.5">
                      <Terminal className="h-3 w-3 text-[#B9F046]" />
                      <span className="font-mono text-[11px] font-semibold text-[#E5E7EB]">
                        {osTab === "windows" ? "powershell" : "bash / zsh"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#E5E7EB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="h-3 w-3 text-[#B9F046]" />
                        <span className="text-[#B9F046]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[#9CA3AF]" />
                        <span>Copy Command</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Syntax-Highlighted Two-Line Command (Zero horizontal scrollbar, clean breakpoint wrap) */}
                <div className="px-4 py-4 font-mono text-[12px] leading-6 whitespace-normal [overflow-wrap:anywhere] select-all selection:bg-[#153026] selection:text-[#B9F046]">
                  <span className="text-[#6B7280] select-none mr-2">
                    {osTab === "windows" ? "PS>" : "$"}
                  </span>
                  <span className="text-[#34D399] font-medium">
                    {osTab === "windows" ? "irm" : "curl -fsSL"}
                  </span>{" "}
                  <span className="text-[#B9F046]">
                    &quot;{origin}/api/install.{osTab === "windows" ? "ps1" : "sh"}
                    <wbr />
                    ?coordinator={encodeURIComponent(activeCoord)}
                    <wbr />
                    &amp;room={selectedRoomId}
                    <wbr />
                    &amp;token={roomToken}&quot;
                  </span>{" "}
                  <span className="text-[#9CA3AF]">|</span>{" "}
                  <span className="text-[#34D399] font-medium">
                    {osTab === "windows" ? "iex" : "sh"}
                  </span>
                </div>

                {/* macOS Terminal Footer */}
                <div className="flex items-center justify-between border-t border-[#1A1E24] bg-[#111419] px-4 py-1.5 font-mono text-[11px] text-[#6B7280]">
                  <span>No pre-install needed · Runs via npx</span>
                  <span>room: {selectedRoomId}</span>
                </div>
              </div>
            ) : osTab === "qr" ? (
              <div className="flex flex-col sm:flex-row items-center gap-6 py-1">
                <div className="shrink-0 rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-2xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Room QR Code"
                      className="h-40 w-40 rounded-lg object-contain"
                    />
                  ) : (
                    <div className="h-40 w-40 flex items-center justify-center text-xs font-mono text-[#64748B]">
                      Generating QR...
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-3 text-xs">
                  <div>
                    <h3 className="font-bold text-[#101828]">
                      Scan with Mobile / Remote Device
                    </h3>
                    <p className="text-[#64748B] mt-0.5 leading-relaxed">
                      Open camera or QR scanner to jump straight into room{" "}
                      <code className="font-mono text-[#101828] font-semibold">{selectedRoomId}</code>.
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-[#22262C] bg-[#0B0D10]">
                    <div className="flex items-center justify-between border-b border-[#1A1E24] bg-[#16191E] px-3 py-1.5">
                      <span className="font-mono text-[10px] text-[#9CA3AF]">join_url</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(
                            `${origin}/?room=${selectedRoomId}&token=${roomToken}`,
                          );
                          setCopiedScript(true);
                          setTimeout(() => setCopiedScript(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-[#E5E7EB] hover:text-[#B9F046] transition cursor-pointer"
                      >
                        {copiedScript ? (
                          <>
                            <Check className="h-3 w-3 text-[#B9F046]" />
                            <span className="text-[#B9F046]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="px-3 py-2.5 font-mono text-[11px] leading-5 text-[#B9F046] [overflow-wrap:anywhere]">
                      {origin}/?<wbr />room={selectedRoomId}<wbr />&amp;token={roomToken}
                    </div>
                  </div>

                  {qrDataUrl && (
                    <a
                      href={qrDataUrl}
                      download={`sharedots-room-${selectedRoomId}-qr.png`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] px-3.5 py-2 text-xs font-bold text-[#B9F046] hover:bg-black transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download QR PNG</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-[#22262C] bg-[#0B0D10] shadow-md">
                  <div className="flex items-center justify-between border-b border-[#22262C] bg-[#16191E] px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
                        <span className="h-3 w-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
                        <span className="h-3 w-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
                        <span className="h-3 w-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#E5E7EB]">
                        invite_token.b64
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyInviteCode}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#E5E7EB] hover:bg-[#282D37] transition cursor-pointer"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-3 w-3 text-[#B9F046]" />
                          <span className="text-[#B9F046]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 text-[#9CA3AF]" />
                          <span>Copy Invite</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="px-4 py-4 font-mono text-xs leading-5 text-[#B9F046] [overflow-wrap:anywhere] select-all">
                    {inviteCode}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
                  <div>
                    <div className="font-bold text-[#101828]">Desktop Tray Companion</div>
                    <p className="text-[11px] text-[#64748B]">
                      Run with native CPU/RAM sliders and zero terminal windows via <code className="font-mono">apps/desktop</code>
                    </p>
                  </div>
                  <a
                    href="#desktop"
                    onClick={(e) => {
                      e.preventDefault();
                      alert("Tauri desktop companion app is located in apps/desktop.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] px-3 py-1.5 text-xs font-bold text-[#B9F046] hover:bg-black transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Desktop App</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Flush Modal Footer Bar */}
        <div className="flex items-center justify-between border-t border-[#F1F5F9] bg-[#F8FAFC] px-6 py-3 text-xs">
          <div className="flex items-center gap-2 font-mono">
            <span
              className={`h-2 w-2 rounded-full ${
                connectedNodes > 0 ? "bg-emerald-500 animate-pulse" : "bg-[#94A3B8]"
              }`}
            />
            <span className="text-[#475467]">
              Active Nodes:{" "}
              <strong className="text-[#101828]">{connectedNodes} connected</strong>
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#64748B]">
            Auto-discovering peers via coordinator
          </span>
        </div>
      </div>
    </div>
  );
}
