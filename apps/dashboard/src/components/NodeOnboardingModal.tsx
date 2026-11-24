"use client";

import { Check, Copy, Download, Monitor, Server, Terminal, X } from "lucide-react";
import React, { useEffect, useState } from "react";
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

type OSTab = "windows" | "linux" | "code";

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

  if (!isOpen) return null;

  const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
  const coordinatorUrl = initialCoordinator || (origin.includes("localhost") || origin.includes("127.0.0.1") ? "https://sharedots.onrender.com" : origin);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl rounded-xl border border-slate-700/80 bg-navy-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                1-Click Node Onboarding
              </h2>
              <p className="text-xs text-slate-400">
                Connect any laptop, workstation, or cloud server into your compute mesh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Room Selector */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-800 bg-navy-950 p-3 text-xs">
            <div className="text-slate-300">
              <span className="font-semibold text-white">Target Compute Room:</span>{" "}
              {rooms.length > 0 ? (
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="ml-2 rounded border border-slate-700 bg-navy-900 px-2 py-1 text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  {rooms.map((r) => (
                    <option key={r.roomId} value={r.roomId}>
                      {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-mono text-blue-400">{currentRoom}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Room Secret:</span>
              <input
                type="text"
                value={roomToken}
                onChange={(e) => setRoomToken(e.target.value)}
                placeholder="sec_..."
                className="w-28 rounded border border-slate-700 bg-navy-900 px-2 py-0.5 font-mono text-[11px] text-slate-200 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* OS Selector Tabs */}
          <div className="flex rounded-lg border border-slate-800 bg-navy-950 p-1">
            <button
              type="button"
              onClick={() => setOsTab("windows")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition ${
                osTab === "windows"
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Monitor className="h-4 w-4" />
              Windows (PowerShell)
            </button>
            <button
              type="button"
              onClick={() => setOsTab("linux")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition ${
                osTab === "linux"
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Terminal className="h-4 w-4" />
              Linux & macOS (Bash)
            </button>
            <button
              type="button"
              onClick={() => setOsTab("code")}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition ${
                osTab === "code"
                  ? "bg-blue-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Download className="h-4 w-4" />
              Invite Code & App
            </button>
          </div>

          {/* Tab Content */}
          {osTab !== "code" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Copy and paste this 1-line command into your terminal:</span>
                <span className="text-[11px] text-slate-500">Zero sudo or admin required</span>
              </div>

              <div className="relative rounded-lg border border-slate-800 bg-navy-950 p-3.5 font-mono text-xs text-emerald-400">
                <div className="break-all pr-12">{currentScript}</div>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded border border-slate-700 bg-navy-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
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
          ) : (
            <div className="space-y-4">
              <div>
                <div className="mb-1 text-xs font-medium text-slate-300">
                  Unified Invite Code:
                </div>
                <div className="relative rounded-lg border border-slate-800 bg-navy-950 p-3 font-mono text-xs text-yellow-400">
                  <div className="break-all pr-16">{inviteCode}</div>
                  <button
                    type="button"
                    onClick={handleCopyInviteCode}
                    className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded border border-slate-700 bg-navy-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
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

              <div className="rounded-lg border border-slate-800/80 bg-navy-950/60 p-4 text-xs space-y-2">
                <div className="font-semibold text-slate-200">
                  Prefer a Desktop Tray Companion App?
                </div>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Run Sharedots with a native OS system tray icon. Adjust CPU and RAM allocation sliders, view real-time task progress, and keep compute online with zero terminal windows.
                </p>
                <div className="pt-1">
                  <a
                    href="#desktop"
                    onClick={(e) => {
                      e.preventDefault();
                      alert("Tauri desktop companion app is located in apps/desktop.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Launch Desktop App (apps/desktop)
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Live Node Detection Status */}
          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-navy-950 px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-slate-300">
                Active Nodes in Room:{" "}
                <span className="font-bold text-white">
                  {workers.filter((w) => w.status !== "offline").length} connected
                </span>
              </span>
            </div>
            <span className="text-[11px] text-slate-500">Listening for new node handshakes...</span>
          </div>
        </div>
      </div>
    </div>
  );
}
