"use client";

import {
  Check,
  Copy,
  Download,
  Monitor,
  QrCode,
  Server,
  Terminal,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import type { LiveWorker, RoomSummary } from "@/lib/types";
import { DEFAULT_COORDINATOR_URL } from "@/lib/siteConfig";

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
  coordinatorUrl = DEFAULT_COORDINATOR_URL,
  initialCoordinator,
  rooms = [],
  workers = [],
}: NodeOnboardingModalProps) {
  const activeRoom = initialRoomId || (rooms[0]?.roomId ?? currentRoom) || "room-default";
  const activeToken = initialToken || defaultToken || "sec_auto";
  const activeCoord = initialCoordinator || coordinatorUrl || DEFAULT_COORDINATOR_URL;

  const [selectedRoomId, setSelectedRoomId] = useState(activeRoom);
  const [roomToken, setRoomToken] = useState(activeToken);
  const [osTab, setOsTab] = useState<"windows" | "linux" | "qr" | "code">("windows");
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [origin, setOrigin] = useState<string>(DEFAULT_COORDINATOR_URL);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal Modal Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#101828]">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#101828] tracking-tight">
                Connect a Worker Node
              </h2>
              <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
                Join any machine to your mesh room with a single command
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

        {/* Main Content */}
        <div className="px-6 pb-6 space-y-4">
          {/* Balanced 2-Column Room & Secret Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <span className="text-[#64748B] font-medium shrink-0">Room</span>
              {rooms.length > 0 ? (
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-right font-mono font-semibold text-[#101828] focus:outline-none cursor-pointer"
                >
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-mono font-semibold text-[#101828] truncate">
                  {selectedRoomId}
                </span>
              )}
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <span className="text-[#64748B] font-medium shrink-0">Secret</span>
              <input
                type="text"
                value={roomToken}
                onChange={(e) => setRoomToken(e.target.value)}
                placeholder="sec_..."
                className="min-w-0 flex-1 bg-transparent text-right font-mono font-semibold text-[#101828] focus:outline-none"
              />
            </label>
          </div>

          {/* Crisp Apple / Linear Segmented Control */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-lg bg-[#F1F5F9] p-1">
            {(
              [
                { id: "windows", label: "Windows", icon: Monitor },
                { id: "linux", label: "Linux / Mac", icon: Terminal },
                { id: "qr", label: "QR Code", icon: QrCode },
                { id: "code", label: "Invite", icon: Download },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = osTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOsTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-white text-[#101828] shadow-2xs"
                      : "text-[#64748B] hover:text-[#101828]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          {osTab === "windows" || osTab === "linux" ? (
            <div className="overflow-hidden rounded-xl bg-[#111315] border border-[#22262C]">
              {/* Clean Minimal Terminal Bar */}
              <div className="flex items-center justify-between border-b border-[#1E2229] px-4 py-2.5">
                <span className="font-mono text-[11px] font-medium text-[#9CA3AF]">
                  {osTab === "windows" ? "PowerShell" : "Terminal (bash / zsh)"}
                </span>

                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  {copiedScript ? (
                    <>
                      <Check className="h-3 w-3 text-[#34D399]" />
                      <span className="text-[#34D399]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Calm Readable Two-Line Command */}
              <div className="px-4 py-4 font-mono text-[12px] leading-6 text-[#E5E7EB] whitespace-normal [overflow-wrap:anywhere] select-all selection:bg-[#153026] selection:text-white">
                <span className="text-[#6B7280] select-none mr-2">
                  {osTab === "windows" ? "PS>" : "$"}
                </span>
                <span>{osTab === "windows" ? "irm" : "curl -fsSL"}</span>{" "}
                <span className="text-[#A7F3D0]">
                  &quot;{origin}/api/install.{osTab === "windows" ? "ps1" : "sh"}
                  <wbr />
                  ?coordinator={encodeURIComponent(activeCoord)}
                  <wbr />
                  &amp;room={selectedRoomId}
                  <wbr />
                  &amp;token={roomToken}&quot;
                </span>{" "}
                <span className="text-[#9CA3AF]">|</span>{" "}
                <span>{osTab === "windows" ? "iex" : "sh"}</span>
              </div>
            </div>
          ) : osTab === "qr" ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="shrink-0 rounded-lg border border-[#E2E8F0] bg-white p-2">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Room QR Code"
                    className="h-36 w-36 rounded object-contain"
                  />
                ) : (
                  <div className="h-36 w-36 flex items-center justify-center text-xs font-mono text-[#64748B]">
                    Generating...
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2.5 text-xs">
                <p className="text-[#475467] leading-relaxed">
                  Scan to open room <code className="font-mono font-semibold text-[#101828]">{selectedRoomId}</code> on another device.
                </p>

                <div className="rounded-lg bg-[#111315] px-3 py-2 font-mono text-[11px] text-[#E5E7EB] [overflow-wrap:anywhere] select-all">
                  {origin}/?<wbr />room={selectedRoomId}<wbr />&amp;token={roomToken}
                </div>

                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`sharedots-room-${selectedRoomId}-qr.png`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#111315] px-3 py-1.5 text-xs font-semibold text-white hover:bg-black transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Save PNG</span>
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl bg-[#111315] border border-[#22262C]">
                <div className="flex items-center justify-between border-b border-[#1E2229] px-4 py-2.5">
                  <span className="font-mono text-[11px] font-medium text-[#9CA3AF]">
                    Invite Code
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-white/10 hover:text-white transition cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3 w-3 text-[#34D399]" />
                        <span className="text-[#34D399]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="px-4 py-3.5 font-mono text-xs leading-5 text-[#A7F3D0] [overflow-wrap:anywhere] select-all">
                  {inviteCode}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
                <span className="text-[#64748B]">Desktop tray app available in <code className="font-mono text-[#101828]">apps/desktop</code></span>
                <a
                  href="#desktop"
                  onClick={(e) => {
                    e.preventDefault();
                    alert("Tauri desktop companion app is located in apps/desktop.");
                  }}
                  className="font-semibold text-[#153026] hover:underline"
                >
                  Open App
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Clean Minimal Footer */}
        <div className="flex items-center justify-between border-t border-[#F1F5F9] bg-[#F8FAFC] px-6 py-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-2 font-mono">
            <span
              className={`h-2 w-2 rounded-full ${
                connectedNodes > 0 ? "bg-emerald-500" : "bg-[#CBD5E1]"
              }`}
            />
            <span>
              {connectedNodes} {connectedNodes === 1 ? "node" : "nodes"} connected
            </span>
          </div>
          <span className="text-[11px]">No pre-install needed · runs via npx</span>
        </div>
      </div>
    </div>
  );
}
