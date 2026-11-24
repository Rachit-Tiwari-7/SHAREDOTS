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
  const activeRoom = initialRoomId || currentRoom || (rooms[0]?.roomId ?? "room-default");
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
    setSelectedRoomId(activeRoom);
  }, [activeRoom]);

  useEffect(() => {
    if (activeToken) {
      setRoomToken(activeToken);
    }
  }, [activeToken]);

  // Compute Base64 unified invite code: sd_join_<base64(json)>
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

  // Generate QR Code data URL whenever room or token changes
  useEffect(() => {
    const joinPayloadUrl = `${origin}/?room=${selectedRoomId}&token=${roomToken}&coordinator=${encodeURIComponent(
      activeCoord
    )}`;
    QRCode.toDataURL(joinPayloadUrl, {
      width: 256,
      margin: 2,
      color: {
        dark: "#1E293B",
        light: "#FFFFFF",
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error("Failed to generate QR code", err));
  }, [origin, selectedRoomId, roomToken, activeCoord]);

  // One-line install scripts pointing to live API endpoints
  const windowsScript = `irm "${origin}/api/install.ps1?coordinator=${encodeURIComponent(
    activeCoord
  )}&room=${selectedRoomId}&token=${roomToken}" | iex`;

  const linuxScript = `curl -fsSL "${origin}/api/install.sh?coordinator=${encodeURIComponent(
    activeCoord
  )}&room=${selectedRoomId}&token=${roomToken}" | sh`;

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

  if (!isOpen) return null;

  const connectedNodes = workers.filter((w) => w.status !== "offline").length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-[#F1F5F9] px-6 py-5 bg-white">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#18181B] text-white shadow-xs">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A] tracking-tight">
                1-Click Node Onboarding
              </h2>
              <p className="text-xs text-[#64748B]">
                Connect any laptop, workstation, or cloud VM to your compute room in seconds
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#94A3B8] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* Room Selector Card */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold uppercase tracking-wider text-[11px] text-[#475467]">
                Target Room:
              </span>
              {rooms.length > 0 ? (
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-medium text-[#0F172A] focus:border-[#0F172A] focus:outline-none shadow-xs"
                >
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-mono font-semibold text-[#0F172A] bg-white px-2.5 py-1 rounded-md border border-[#E2E8F0]">
                  {selectedRoomId}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-semibold uppercase tracking-wider text-[11px] text-[#475467]">
                Room Secret:
              </span>
              <input
                type="text"
                value={roomToken}
                onChange={(e) => setRoomToken(e.target.value)}
                placeholder="sec_..."
                className="w-32 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono text-xs font-semibold text-[#0F172A] focus:border-[#0F172A] focus:outline-none shadow-xs"
              />
            </div>
          </div>

          {/* OS Selector Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1 gap-1">
            <button
              type="button"
              onClick={() => setOsTab("windows")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold tracking-wide transition-all ${
                osTab === "windows"
                  ? "bg-[#18181B] text-white shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A] hover:bg-white"
              }`}
            >
              <Monitor className="h-4 w-4" />
              Windows
            </button>
            <button
              type="button"
              onClick={() => setOsTab("linux")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold tracking-wide transition-all ${
                osTab === "linux"
                  ? "bg-[#18181B] text-white shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A] hover:bg-white"
              }`}
            >
              <Terminal className="h-4 w-4" />
              Linux / Mac
            </button>
            <button
              type="button"
              onClick={() => setOsTab("qr")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold tracking-wide transition-all ${
                osTab === "qr"
                  ? "bg-[#18181B] text-white shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A] hover:bg-white"
              }`}
            >
              <QrCode className="h-4 w-4" />
              Scan QR
            </button>
            <button
              type="button"
              onClick={() => setOsTab("code")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold tracking-wide transition-all ${
                osTab === "code"
                  ? "bg-[#18181B] text-white shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A] hover:bg-white"
              }`}
            >
              <Download className="h-4 w-4" />
              Invite / App
            </button>
          </div>

          {/* Tab Content */}
          {osTab === "windows" || osTab === "linux" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0F172A]">
                  Paste this 1-line command into {osTab === "windows" ? "PowerShell" : "Terminal"}:
                </span>
                <span className="text-[11px] text-[#64748B]">
                  No pre-install needed (runs via npx)
                </span>
              </div>

              {/* Clean Dark Terminal Frame */}
              <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#121316] shadow-md">
                {/* Window Header */}
                <div className="flex items-center justify-between border-b border-[#27272A] bg-[#18191E] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/90" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/90" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]/90" />
                    <span className="ml-2 font-mono text-[11px] text-[#94A3B8]">
                      {osTab === "windows" ? "PowerShell" : "bash / zsh"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="flex items-center gap-1.5 rounded-md border border-[#3F3F46] bg-[#27272A] px-3 py-1 font-mono text-xs font-medium text-white hover:bg-[#3F3F46] active:scale-95 transition"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-neutral-300" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Command Line with Clean Monochrome Text */}
                <div className="p-4 font-mono text-xs leading-relaxed text-[#E2E8F0] break-all select-all selection:bg-neutral-700 selection:text-white">
                  {currentScript}
                </div>
              </div>
            </div>
          ) : osTab === "qr" ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex flex-col items-center justify-center p-2 rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Room QR Code" className="h-44 w-44 rounded-lg object-contain" />
                ) : (
                  <div className="h-44 w-44 flex items-center justify-center text-xs font-mono text-[#64748B]">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3 text-xs">
                <div>
                  <h3 className="font-semibold text-[#0F172A] text-xs uppercase tracking-wide">
                    Scan with Phone / Mobile Worker
                  </h3>
                  <p className="text-[11px] text-[#64748B] leading-relaxed mt-1">
                    Scan with your camera or QR reader to instantly open this compute room, inspect live tasks, and pair remote nodes.
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="font-semibold uppercase tracking-wider text-[10px] text-[#475467]">
                    Direct Web Join Link:
                  </span>
                  <div className="relative rounded-lg border border-[#27272A] bg-[#121316] p-2.5 font-mono text-xs text-[#E2E8F0]">
                    <div className="break-all pr-14 leading-relaxed">{`${origin}/?room=${selectedRoomId}&token=${roomToken}`}</div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(`${origin}/?room=${selectedRoomId}&token=${roomToken}`);
                        setCopiedScript(true);
                        setTimeout(() => setCopiedScript(false), 2000);
                      }}
                      className="absolute right-2 top-2 flex items-center gap-1 rounded bg-[#27272A] hover:bg-[#3F3F46] px-2 py-1 text-[10px] font-medium text-white transition border border-[#3F3F46]"
                    >
                      {copiedScript ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copiedScript ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                {qrDataUrl && (
                  <div>
                    <a
                      href={qrDataUrl}
                      download={`sharedots-room-${selectedRoomId}-qr.png`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] transition"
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
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#0F172A]">
                  Unified Base64 Mesh Invite Code:
                </div>
                <div className="relative rounded-xl border border-[#27272A] bg-[#121316] p-3.5 font-mono text-xs text-[#E2E8F0]">
                  <div className="break-all pr-16">{inviteCode}</div>
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md border border-[#3F3F46] bg-[#27272A] px-3 py-1 text-xs font-medium text-white hover:bg-[#3F3F46] transition"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-neutral-300" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs space-y-2">
                <div className="font-semibold uppercase tracking-wide text-[#0F172A]">
                  Prefer a Desktop Tray Companion App?
                </div>
                <p className="text-[#64748B] text-[11px] leading-relaxed">
                  Run Sharedots with a native OS system tray icon. Adjust CPU and RAM allocation sliders, view real-time task progress, and keep compute online with zero terminal windows.
                </p>
                <div className="pt-1">
                  <a
                    href="#desktop"
                    onClick={(e) => {
                      e.preventDefault();
                      alert("Tauri desktop companion app is located in apps/desktop.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3.5 py-1.5 font-medium text-xs text-white hover:bg-[#27272A] transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Launch Desktop App (apps/desktop)
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Minimal Clean Status Indicator */}
          <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[#475467]">
                Active Nodes in Room:{" "}
                <span className="font-semibold text-[#0F172A]">
                  {connectedNodes} connected
                </span>
              </span>
            </div>
            <span className="text-[11px] text-[#94A3B8] font-mono">
              Auto-discovering peers via coordinator...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
