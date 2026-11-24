"use client";

import { Check, Copy, Download, Monitor, QrCode, Server, Terminal, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { encodeInviteCode } from "@sharedots/protocol/invite";
import type { LiveWorker, RoomSummary } from "@/lib/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  rooms: RoomSummary[];
  workers: LiveWorker[];
  initialRoomId?: string;
  initialToken?: string;
  initialCoordinator?: string;
}

type OSTab = "windows" | "linux" | "qr" | "code";

export function NodeOnboardingModal({
  isOpen,
  onClose,
  rooms,
  workers,
  initialRoomId,
  initialToken,
  initialCoordinator,
}: Props) {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId || "");
  const [roomToken, setRoomToken] = useState<string>(initialToken || "sec_auto");
  const [osTab, setOsTab] = useState<OSTab>("windows");
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>("http://localhost:3000");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (initialRoomId) {
      setSelectedRoomId(initialRoomId);
    } else if (rooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(rooms[0]?.roomId || "default-room");
    }
  }, [rooms, selectedRoomId, initialRoomId]);

  useEffect(() => {
    if (initialToken) {
      setRoomToken(initialToken);
    }
  }, [initialToken]);

  const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
  const coordinatorUrl = initialCoordinator || (origin.includes("localhost") || origin.includes("127.0.0.1") ? "https://sharedots.onrender.com" : origin);

  // Generate high-resolution QR code
  useEffect(() => {
    const targetUrl = `${origin}/?room=${encodeURIComponent(currentRoom)}&token=${encodeURIComponent(roomToken)}&coordinator=${encodeURIComponent(coordinatorUrl)}`;
    QRCode.toDataURL(targetUrl, {
      margin: 2,
      scale: 8,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [currentRoom, roomToken, coordinatorUrl, origin]);

  if (!isOpen) return null;

  // Compute invite code
  let inviteCode = "";
  try {
    inviteCode = encodeInviteCode(coordinatorUrl, currentRoom, roomToken);
  } catch {
    inviteCode = `sd_join_${currentRoom}`;
  }

  const linuxScript = `curl -fsSL "${origin}/api/install.sh?coordinator=${encodeURIComponent(coordinatorUrl)}&room=${encodeURIComponent(currentRoom)}&token=${encodeURIComponent(roomToken)}" | bash`;
  const windowsScript = `irm "${origin}/api/install.ps1?coordinator=${encodeURIComponent(coordinatorUrl)}&room=${encodeURIComponent(currentRoom)}&token=${encodeURIComponent(roomToken)}" | iex`;

  const currentScript = osTab === "windows" ? windowsScript : linuxScript;

  const handleCopyScript = () => {
    void navigator.clipboard.writeText(currentScript);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  const handleCopyInviteCode = () => {
    void navigator.clipboard.writeText(inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-fade-in">
      <div className="machined-silver-card relative w-full max-w-2xl rounded-xl border border-silver-400/90 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-silver-300/80 p-5 bg-gradient-to-r from-white/90 via-silver-100/80 to-white/90">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black text-white shadow-md border border-neutral-800">
              <Server className="h-5 w-5 text-silver-200" />
            </div>
            <div>
              <h2 className="text-base font-black text-black tracking-tight uppercase">
                1-Click Node Onboarding
              </h2>
              <p className="text-xs font-semibold text-silver-700">
                Connect any laptop, workstation, or cloud VM to your compute room in seconds
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-silver-600 hover:bg-silver-200 hover:text-black transition border border-transparent hover:border-silver-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Room Selector */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-silver-300 bg-white/90 p-3.5 text-xs shadow-xs">
            <div className="text-black font-medium">
              <span className="font-black text-black uppercase tracking-wider text-[11px]">Target Room:</span>{" "}
              {rooms.length > 0 ? (
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="ml-2 rounded-md border border-silver-400 bg-white px-2.5 py-1 text-black font-bold focus:border-black focus:outline-none"
                >
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-mono font-black text-black">{currentRoom}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-black text-black uppercase tracking-wider text-[11px]">Room Secret:</span>
              <input
                type="text"
                value={roomToken}
                onChange={(e) => setRoomToken(e.target.value)}
                placeholder="sec_..."
                className="w-28 rounded-md border border-silver-400 bg-white px-2.5 py-1 font-mono text-[11px] text-black font-bold focus:border-black focus:outline-none"
              />
            </div>
          </div>

          {/* OS Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 rounded-lg border border-silver-300 bg-silver-200/70 p-1 gap-1">
            <button
              type="button"
              onClick={() => setOsTab("windows")}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-[11px] font-black uppercase tracking-wider transition-all duration-200 ${
                osTab === "windows"
                  ? "bg-black text-white shadow-sm"
                  : "text-silver-700 hover:text-black hover:bg-white/50"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Windows
            </button>
            <button
              type="button"
              onClick={() => setOsTab("linux")}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-[11px] font-black uppercase tracking-wider transition-all duration-200 ${
                osTab === "linux"
                  ? "bg-black text-white shadow-sm"
                  : "text-silver-700 hover:text-black hover:bg-white/50"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              Linux / Mac
            </button>
            <button
              type="button"
              onClick={() => setOsTab("qr")}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-[11px] font-black uppercase tracking-wider transition-all duration-200 ${
                osTab === "qr"
                  ? "bg-black text-white shadow-sm"
                  : "text-silver-700 hover:text-black hover:bg-white/50"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              Scan QR
            </button>
            <button
              type="button"
              onClick={() => setOsTab("code")}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-[11px] font-black uppercase tracking-wider transition-all duration-200 ${
                osTab === "code"
                  ? "bg-black text-white shadow-sm"
                  : "text-silver-700 hover:text-black hover:bg-white/50"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              Invite / App
            </button>
          </div>

          {/* Tab Content */}
          {osTab === "windows" || osTab === "linux" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-black">
                  Paste this 1-line command into {osTab === "windows" ? "PowerShell" : "Terminal"}:
                </span>
                <span className="text-[11px] text-silver-600 font-semibold">No pre-install needed (runs via npx)</span>
              </div>

              <div className="relative rounded-lg border border-neutral-800 bg-neutral-950 p-4 font-mono text-xs text-emerald-400 shadow-inner">
                <div className="break-all pr-14 leading-relaxed">{currentScript}</div>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-bold text-white hover:border-neutral-500 hover:bg-black transition"
                >
                  {copiedScript ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : osTab === "qr" ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-lg border border-silver-300 bg-white/90 p-4 shadow-xs">
              <div className="flex flex-col items-center justify-center p-2 rounded-lg border border-silver-400 bg-white shadow-sm">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Room QR Code" className="h-44 w-44 rounded object-contain" />
                ) : (
                  <div className="h-44 w-44 flex items-center justify-center text-xs font-mono text-silver-500">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2.5 text-xs">
                <div>
                  <h3 className="font-black text-black uppercase tracking-wider text-xs">
                    Scan with Phone / Mobile Worker
                  </h3>
                  <p className="text-[11px] text-silver-700 font-medium leading-relaxed mt-0.5">
                    Scan with your camera or QR reader to instantly open this compute room, inspect live tasks, and pair remote nodes.
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="font-black text-black uppercase tracking-wider text-[10px]">Direct Web Join Link:</span>
                  <div className="relative rounded-md border border-neutral-800 bg-neutral-950 p-2 font-mono text-[11px] text-emerald-400 shadow-inner">
                    <div className="break-all pr-14 leading-relaxed">{`${origin}/?room=${currentRoom}&token=${roomToken}`}</div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(`${origin}/?room=${currentRoom}&token=${roomToken}`);
                        setCopiedScript(true);
                        setTimeout(() => setCopiedScript(false), 2000);
                      }}
                      className="absolute right-2 top-2 flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-black transition"
                    >
                      {copiedScript ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copiedScript ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                {qrDataUrl && (
                  <div className="pt-0.5">
                    <a
                      href={qrDataUrl}
                      download={`sharedots-room-${currentRoom}-qr.png`}
                      className="inline-flex items-center gap-1.5 rounded-md bg-black px-3 py-1.5 text-xs font-bold text-white hover:bg-neutral-900 transition border border-neutral-800 shadow-sm"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Save QR Image (PNG)
                    </a>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 text-xs font-black text-black uppercase tracking-wider">
                  Unified Base64 Mesh Invite Code:
                </div>
                <div className="relative rounded-lg border border-neutral-800 bg-neutral-950 p-3.5 font-mono text-xs text-yellow-300 shadow-inner">
                  <div className="break-all pr-16">{inviteCode}</div>
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-bold text-white hover:border-neutral-500 transition"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-silver-300 bg-white/80 p-4 text-xs space-y-2">
                <div className="font-black text-black uppercase tracking-wider">
                  Prefer a Desktop Tray Companion App?
                </div>
                <p className="text-silver-700 text-[11px] font-medium leading-relaxed">
                  Run Sharedots with a native OS system tray icon. Adjust CPU and RAM allocation sliders, view real-time task progress, and keep compute online with zero terminal windows.
                </p>
                <div className="pt-1">
                  <a
                    href="#desktop"
                    onClick={(e) => {
                      e.preventDefault();
                      alert("Tauri desktop companion app is located in apps/desktop.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-black px-3.5 py-1.5 font-bold text-xs text-white hover:bg-neutral-900 shadow-sm border border-neutral-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Launch Desktop App (apps/desktop)
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Live Node Detection Status */}
          <div className="flex items-center justify-between rounded-lg border border-silver-300 bg-white/80 px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
              </span>
              <span className="text-silver-800 font-semibold">
                Active Nodes in Room:{" "}
                <span className="font-black text-black">
                  {workers.filter((w) => w.status !== "offline").length} connected
                </span>
              </span>
            </div>
            <span className="text-[11px] text-silver-600 font-mono font-bold">Auto-discovering peers...</span>
          </div>
        </div>
      </div>
    </div>
  );
}
