"use client";

import { decodeInviteCode, encodeInviteCode } from "@sharedots/protocol/invite";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Monitor,
  Play,
  RefreshCw,
  Terminal,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { pushAppNotification } from "@/lib/notificationsStore";
import { DEFAULT_COORDINATOR_URL } from "@/lib/siteConfig";
import type { LiveWorker } from "@/lib/types";

interface JoinRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoomId?: string | null;
  currentToken?: string | null;
  currentCoordinator?: string | null;
  workers: LiveWorker[];
  onJoinRoom: (params: { coordinatorUrl?: string | null; roomId: string; token: string }) => void;
}

interface DaemonStatusResponse {
  canControlLocalDaemon?: boolean;
  hosted?: boolean;
  started?: boolean;
  running?: boolean;
  pid?: number | null;
  reason?: string;
  logTail?: string;
  binaryAvailable?: boolean;
}

type DaemonUiPhase =
  | "idle"
  | "starting"
  | "started_waiting_heartbeat"
  | "connected"
  | "prompt_manual_start";

export function JoinRoomModal({
  isOpen,
  onClose,
  currentRoomId,
  currentToken,
  currentCoordinator,
  workers,
  onJoinRoom,
}: JoinRoomModalProps) {
  const [rawCode, setRawCode] = useState("");
  const [roomId, setRoomId] = useState(currentRoomId || "");
  const [token, setToken] = useState(currentToken || "");
  const [coordinatorUrl, setCoordinatorUrl] = useState(
    currentCoordinator || DEFAULT_COORDINATOR_URL,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [phase, setPhase] = useState<DaemonUiPhase>("idle");
  const [daemonPid, setDaemonPid] = useState<number | null>(null);
  const [daemonReason, setDaemonReason] = useState<string | null>(null);
  const [daemonLogTail, setDaemonLogTail] = useState<string | null>(null);
  const [canAutoStart, setCanAutoStart] = useState<boolean | null>(null);
  const [osTab, setOsTab] = useState<"cli" | "windows" | "linux">("cli");
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [origin, setOrigin] = useState<string>(DEFAULT_COORDINATOR_URL);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      const isWin = navigator.userAgent.toLowerCase().includes("win");
      setOsTab((prev) => (prev === "cli" ? "cli" : isWin ? "windows" : "linux"));
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (!rawCode) {
      setRoomId(currentRoomId || "");
      setToken(currentToken || "");
      setCoordinatorUrl(currentCoordinator || DEFAULT_COORDINATOR_URL);
    }
    fetch("/api/local-daemon", { cache: "no-store" })
      .then((res) => res.json() as Promise<DaemonStatusResponse>)
      .then((data) => {
        setCanAutoStart(Boolean(data.canControlLocalDaemon));
      })
      .catch(() => {
        setCanAutoStart(false);
      });
  }, [isOpen, currentRoomId, currentToken, currentCoordinator, rawCode]);

  const decodedCode = useMemo(() => {
    if (!rawCode.trim()) return null;
    return decodeInviteCode(rawCode);
  }, [rawCode]);

  const handleCodeChange = (nextVal: string) => {
    setRawCode(nextVal);
    setFormError(null);
    const decoded = decodeInviteCode(nextVal);
    if (decoded) {
      setRoomId(decoded.roomId);
      setToken(decoded.token);
      setCoordinatorUrl(decoded.coordinatorUrl);
    }
  };

  const activeRoomWorkers = useMemo(() => {
    const cleanRoom = roomId.trim();
    if (!cleanRoom) return [];
    return workers.filter((w) => w.roomId === cleanRoom && w.status !== "offline");
  }, [workers, roomId]);

  // Transition automatically to connected once a live worker heartbeats into the target room
  useEffect(() => {
    if (phase === "started_waiting_heartbeat" || phase === "prompt_manual_start") {
      if (activeRoomWorkers.length > 0) {
        setPhase("connected");
        setDaemonReason(null);
      }
    }
  }, [activeRoomWorkers.length, phase]);

  // If local daemon was started but no worker registered within 8s, prompt the user cleanly
  useEffect(() => {
    if (phase !== "started_waiting_heartbeat") return;
    const timer = setTimeout(() => {
      if (activeRoomWorkers.length === 0) {
        setPhase("prompt_manual_start");
        setDaemonReason(
          "Daemon process launched, but no worker heartbeat appeared in this room yet. Verify logs or run the manual join command below.",
        );
      }
    }, 8000);
    return () => clearTimeout(timer);
  }, [phase, activeRoomWorkers.length]);

  const inviteCode = useMemo(() => {
    const c = (coordinatorUrl || DEFAULT_COORDINATOR_URL).trim().replace(/\/+$/, "");
    const r = roomId.trim();
    const t = token.trim();
    if (!c || !r || !t) return "";
    try {
      return encodeInviteCode(c, r, t);
    } catch {
      return "";
    }
  }, [coordinatorUrl, roomId, token]);

  const cliCommand = inviteCode
    ? `npx -y @sharedots/cli up --join "${inviteCode}"`
    : `npx -y @sharedots/cli worker start --coordinator "${coordinatorUrl.trim() || DEFAULT_COORDINATOR_URL}" --room "${roomId.trim()}" --token "${token.trim()}"`;

  const windowsScript = `irm "${origin}/api/install.ps1?coordinator=${encodeURIComponent(
    coordinatorUrl.trim() || DEFAULT_COORDINATOR_URL,
  )}&room=${encodeURIComponent(roomId.trim())}&token=${encodeURIComponent(token.trim())}" | iex`;

  const linuxScript = `curl -fsSL "${origin}/api/install.sh?coordinator=${encodeURIComponent(
    coordinatorUrl.trim() || DEFAULT_COORDINATOR_URL,
  )}&room=${encodeURIComponent(roomId.trim())}&token=${encodeURIComponent(token.trim())}" | sh`;

  const displayedCommand =
    osTab === "cli" ? cliCommand : osTab === "windows" ? windowsScript : linuxScript;

  const attemptJoinAndStartDaemon = useCallback(async () => {
    const cleanRoom = roomId.trim();
    const cleanToken = token.trim();
    const cleanCoord = (coordinatorUrl.trim() || DEFAULT_COORDINATOR_URL).replace(/\/+$/, "");

    if (!cleanRoom || !cleanToken) {
      setFormError(
        rawCode.trim() && !decodedCode
          ? "Could not decode invite code. Expected an sd_join_... token, a dashboard join URL, or manual Room ID + Secret."
          : "Room ID and Room Secret are required to join a room.",
      );
      return;
    }

    setFormError(null);
    setDaemonReason(null);
    setDaemonLogTail(null);

    // 1. Update dashboard telemetry context immediately to this room
    onJoinRoom({
      coordinatorUrl: cleanCoord,
      roomId: cleanRoom,
      token: cleanToken,
    });

    pushAppNotification({
      kind: "success",
      category: "settings",
      title: `Joined room "${cleanRoom}"`,
      detail: `Dashboard switched to ${cleanCoord} (room ${cleanRoom}). Checking local daemon...`,
      actionLabel: "Overview",
      actionTarget: { type: "tab", tab: "overview" },
    });

    // Check if an online worker is already registered in this room
    const alreadyConnected = workers.some(
      (w) => w.roomId === cleanRoom && w.status !== "offline",
    );
    if (alreadyConnected) {
      setPhase("connected");
      return;
    }

    // 2. Attempt automatic background daemon startup via /api/local-daemon (works on localhost)
    setPhase("starting");
    try {
      const res = await fetch("/api/local-daemon", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          coordinatorUrl: cleanCoord,
          roomId: cleanRoom,
          token: cleanToken,
        }),
      });
      const data = (await res.json()) as DaemonStatusResponse;
      setCanAutoStart(Boolean(data.canControlLocalDaemon));

      if (data.started && data.running) {
        setDaemonPid(data.pid ?? null);
        setPhase("started_waiting_heartbeat");
      } else {
        setDaemonPid(data.pid ?? null);
        setDaemonReason(
          data.reason ||
            "Background worker daemon is not running yet. Start it with one of the commands below.",
        );
        setDaemonLogTail(data.logTail ?? null);
        setPhase("prompt_manual_start");
      }
    } catch (err) {
      setCanAutoStart(false);
      setDaemonReason(
        err instanceof Error
          ? err.message
          : "Could not reach local daemon controller. Run the command below to start the daemon.",
      );
      setPhase("prompt_manual_start");
    }
  }, [coordinatorUrl, decodedCode, onJoinRoom, rawCode, roomId, token, workers]);

  const handleCopyCommand = () => {
    void navigator.clipboard?.writeText(displayedCommand);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#101828] tracking-tight">
                Join Compute Room via Code
              </h2>
              <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
                Paste an <code className="font-mono text-[#101828]">sd_join_...</code> invite code or room credentials to connect &amp; start your worker daemon
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close join room modal"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#101828] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-6 space-y-4">
          {/* Invite Code Paste Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#344054]">
                Paste Invite Code or Join URL
              </label>
              {rawCode.trim() && (
                <span
                  className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    decodedCode
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {decodedCode ? "Decoded ✓" : "Waiting for valid sd_join_... or URL"}
                </span>
              )}
            </div>
            <textarea
              rows={2}
              value={rawCode}
              onChange={(e) => handleCodeChange(e.target.value)}
              placeholder="sd_join_eyJjIjoiaHR0cHM6Ly8uLi4ifQ... or https://.../dashboard?room=...&token=..."
              className="w-full rounded-xl border border-[#D0D5DD] bg-[#F8FAFC] px-3 py-2.5 font-mono text-xs text-[#101828] placeholder:text-[#94A3B8] focus:border-[#153026] focus:bg-white focus:outline-none resize-none"
            />
          </div>

          {/* Decoded / Manual Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <span className="text-[11px] text-[#64748B] font-medium">Room ID</span>
              <input
                type="text"
                value={roomId}
                onChange={(e) => {
                  setRoomId(e.target.value);
                  setFormError(null);
                }}
                placeholder="room-xxxxxxxx"
                className="bg-transparent font-mono font-semibold text-[#101828] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <span className="text-[11px] text-[#64748B] font-medium">Room Secret</span>
              <input
                type="password"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  setFormError(null);
                }}
                placeholder="64-char hex or sec_..."
                className="bg-transparent font-mono font-semibold text-[#101828] focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs">
            <span className="text-[11px] text-[#64748B] font-medium">Coordinator URL</span>
            <input
              type="text"
              value={coordinatorUrl}
              onChange={(e) => setCoordinatorUrl(e.target.value)}
              placeholder={DEFAULT_COORDINATOR_URL}
              className="bg-transparent font-mono font-semibold text-[#101828] focus:outline-none"
            />
          </label>

          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {/* Primary Action */}
          <button
            type="button"
            disabled={phase === "starting"}
            onClick={() => void attemptJoinAndStartDaemon()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#153026] px-4 py-2.5 text-xs font-extrabold text-[#B9F046] hover:bg-[#1d4033] transition disabled:opacity-60 cursor-pointer shadow-xs"
          >
            {phase === "starting" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Joining Room &amp; Starting Daemon...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Join Room &amp; Ensure Daemon Running</span>
              </>
            )}
          </button>

          {/* Daemon Verification & Prompt Section */}
          {phase === "started_waiting_heartbeat" && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                <span>
                  Local worker daemon started{daemonPid ? ` (PID ${daemonPid})` : ""} — waiting for heartbeat in{" "}
                  <code className="font-mono">{roomId}</code>...
                </span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Your machine is registering with {coordinatorUrl}. This will switch to Connected automatically.
              </p>
            </div>
          )}

          {phase === "connected" && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-bold">
                    Connected to room <code className="font-mono">{roomId}</code>
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    {activeRoomWorkers.length} active worker{activeRoomWorkers.length === 1 ? "" : "s"} online
                    {daemonPid ? ` · Local daemon PID ${daemonPid}` : ""}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
              >
                Done
              </button>
            </div>
          )}

          {phase === "prompt_manual_start" && (
            <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 text-xs text-amber-950">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Room joined in Dashboard, but background daemon is not running yet
                    </p>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      {daemonReason ||
                        "Start the worker process on your machine with one command to join the compute mesh."}
                    </p>
                  </div>
                </div>
                {canAutoStart && (
                  <button
                    type="button"
                    onClick={() => void attemptJoinAndStartDaemon()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>

              {daemonLogTail && (
                <pre className="max-h-24 overflow-y-auto rounded-lg bg-[#111315] p-2.5 font-mono text-[10px] text-rose-300 whitespace-pre-wrap">
                  {daemonLogTail}
                </pre>
              )}

              {/* Command Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-amber-100/80 p-1">
                {(
                  [
                    { id: "cli", label: "npx CLI", icon: Terminal },
                    { id: "windows", label: "PowerShell", icon: Monitor },
                    { id: "linux", label: "Linux / Mac", icon: Terminal },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOsTab(tab.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-semibold transition cursor-pointer ${
                        osTab === tab.id
                          ? "bg-white text-[#101828] shadow-2xs"
                          : "text-amber-900 hover:text-black"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="overflow-hidden rounded-xl bg-[#111315] border border-[#22262C]">
                <div className="flex items-center justify-between border-b border-[#1E2229] px-3 py-2">
                  <span className="font-mono text-[10px] text-[#9CA3AF]">
                    Run on your worker machine
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCommand}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] text-[#D1D5DB] hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    {copiedCmd ? (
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
                <div className="px-3 py-2.5 font-mono text-[11px] leading-5 text-[#A7F3D0] [overflow-wrap:anywhere] select-all">
                  {displayedCommand}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#F1F5F9] bg-[#F8FAFC] px-6 py-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-2 font-mono">
            <span
              className={`h-2 w-2 rounded-full ${
                activeRoomWorkers.length > 0 ? "bg-emerald-500" : "bg-[#CBD5E1]"
              }`}
            />
            <span>
              {roomId.trim()
                ? `${activeRoomWorkers.length} online in ${roomId.trim()}`
                : "Paste invite code to connect"}
            </span>
          </div>
          <span className="text-[11px]">
            {canAutoStart === true
              ? "Local auto-start enabled"
              : canAutoStart === false
                ? "Remote browser mode (CLI prompt fallback)"
                : "Checking local daemon..."}
          </span>
        </div>
      </div>
    </div>
  );
}
