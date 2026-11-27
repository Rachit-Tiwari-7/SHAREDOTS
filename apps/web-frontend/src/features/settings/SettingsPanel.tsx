"use client";

import {
  BookmarkPlus,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Sparkles,
  Trash2,
} from "lucide-react";
import { CircuitLogoSvg } from "@/components/logo";
import { useAuthContext } from "@/context/auth-provider";
import { APP_ROUTES } from "@/lib/routes";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  deleteUserRoomMutationFn,
  saveUserRoomMutationFn,
  userRoomsQueryFn,
} from "@/lib/api";
import { pushAppNotification } from "@/lib/notificationsStore";
import { DEFAULT_COORDINATOR_URL, LOCAL_COORDINATOR_URL } from "@/lib/siteConfig";

interface Props {
  online: boolean;
  cliRoomId: string | null;
  cliToken: string | null;
  cliCoordinator: string | null;
  onChangeCoordinator?: (url: string | null) => void;
  onOpenJoinModal?: () => void;
  onOpenAccount?: () => void;
  onEnterGalaxy: () => void;
}

/** Full-bleed Mesh & Control Plane Settings using clean horizontal sections and the Sharedots emblem. */
export function SettingsPanel({
  online,
  cliRoomId,
  cliToken,
  cliCoordinator,
  onChangeCoordinator,
  onOpenJoinModal,
  onOpenAccount,
  onEnterGalaxy,
}: Props) {
  const { user } = useAuthContext();
  const [showToken, setShowToken] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [coordInput, setCoordInput] = useState(cliCoordinator || "");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [hmacStrict, setHmacStrict] = useState(true);
  const [gpuOptIn, setGpuOptIn] = useState(false);
  const [savedRooms, setSavedRooms] = useState<
    Array<{ roomId: string; name: string; coordinatorUrl: string; token?: string }>
  >([]);
  const [roomSyncMsg, setRoomSyncMsg] = useState<string | null>(null);
  const [isSavingRoom, setIsSavingRoom] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("sharedots.prefs");
      if (stored) {
        const p = JSON.parse(stored) as {
          autoRefresh?: boolean;
          hmacStrict?: boolean;
          gpuOptIn?: boolean;
        };
        if (typeof p.autoRefresh === "boolean") setAutoRefresh(p.autoRefresh);
        if (typeof p.hmacStrict === "boolean") setHmacStrict(p.hmacStrict);
        if (typeof p.gpuOptIn === "boolean") setGpuOptIn(p.gpuOptIn);
      }
    } catch {
      // ignore storage errors
    }

  }, []);

  useEffect(() => {
    if (!user) {
      setSavedRooms([]);
      return;
    }
    userRoomsQueryFn()
      .then((res) => {
        if (Array.isArray(res?.rooms)) setSavedRooms(res.rooms);
      })
      .catch(() => {
        // user may be in judge/local bypass mode without Mongo JWT
      });
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "sharedots.prefs",
        JSON.stringify({ autoRefresh, hmacStrict, gpuOptIn }),
      );
    } catch {
      // ignore storage errors
    }
  }, [autoRefresh, hmacStrict, gpuOptIn]);

  const coordinatorDisplay = cliCoordinator || `${DEFAULT_COORDINATOR_URL} (default)`;
  const roomDisplay = cliRoomId || "default-room";
  const tokenDisplay = cliToken || "not-configured";

  const copyValue = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleSaveCurrentRoom = async () => {
    setIsSavingRoom(true);
    setRoomSyncMsg(null);
    try {
      const targetUrl = (coordInput || cliCoordinator || DEFAULT_COORDINATOR_URL).trim();
      const res = await saveUserRoomMutationFn({
        roomId: roomDisplay,
        name: roomDisplay,
        coordinatorUrl: targetUrl,
        token: cliToken || undefined,
      });
      const saved = res?.data?.room;
      if (saved) {
        setSavedRooms((prev) => [saved, ...prev.filter((r) => r.roomId !== saved.roomId)]);
        setRoomSyncMsg("Saved to your Sharedots account");
        pushAppNotification({
          kind: "success",
          category: "settings",
          title: `Saved room "${saved.roomId}"`,
          detail: `Synced room configuration (${saved.coordinatorUrl}) to your Sharedots account.`,
          actionLabel: "Settings",
          actionTarget: { type: "sidebar", nav: "settings" },
        });
      }
    } catch (err: any) {
      setRoomSyncMsg(err?.message || "Sign in to sync rooms across devices");
    } finally {
      setIsSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      await deleteUserRoomMutationFn(roomId);
      setSavedRooms((prev) => prev.filter((r) => r.roomId !== roomId));
      pushAppNotification({
        kind: "info",
        category: "settings",
        title: `Removed saved room "${roomId}"`,
        detail: "Removed saved room bookmark from your Sharedots account.",
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7 bg-white divide-y divide-[#EAECF0]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div className="flex items-center gap-3.5 min-w-0">
          <CircuitLogoSvg size="36px" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-base font-extrabold text-[#101828] tracking-tight">
                Mesh &amp; Control Plane Settings
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  online
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-emerald-500" : "bg-rose-500"}`} />
                {online ? "Coordinator Connected" : "Coordinator Offline"}
              </span>
            </div>
            <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
              Coordinator endpoint metadata, room credentials, and telemetry preferences.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenAccount ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#344054] hover:bg-[#F9FAFB] transition cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Account Security
            </button>
          ) : (
            <Link
              href={APP_ROUTES.account}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#344054] hover:bg-[#F9FAFB] transition whitespace-nowrap"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Account Security
            </Link>
          )}
          <button
            type="button"
            onClick={onEnterGalaxy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B9F046] hover:bg-[#a9e235] px-3 py-1.5 text-xs font-extrabold text-[#0A0B0D] transition cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Mesh
          </button>
        </div>
      </div>

      {/* Section 1: Active Coordinator & Room */}
      <section className="py-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#101828]">Active Coordinator &amp; Room</h2>
            <p className="hidden md:block text-xs text-[#64748B]">
              Configure which Sharedots coordinator URL and room secret the dashboard connects to.
            </p>
          </div>
          {onOpenJoinModal && (
            <button
              type="button"
              onClick={onOpenJoinModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#153026] px-3 py-1.5 text-xs font-bold text-[#B9F046] hover:bg-[#1e4235] transition cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Join Room via Code</span>
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#344054] mb-1.5">
              Coordinator URL
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-3 py-2">
              <input
                type="text"
                value={coordInput}
                onChange={(e) => setCoordInput(e.target.value)}
                placeholder={DEFAULT_COORDINATOR_URL}
                className="w-full bg-transparent font-mono text-xs text-[#101828] outline-none"
              />
              {onChangeCoordinator && (
                <button
                  type="button"
                  onClick={() => onChangeCoordinator(coordInput || null)}
                  className="shrink-0 rounded-md bg-[#153026] px-2.5 py-1 text-[11px] font-bold text-[#B9F046] hover:bg-[#1e4235] cursor-pointer"
                >
                  Apply
                </button>
              )}
              <button
                type="button"
                onClick={() => copyValue("coord", cliCoordinator || DEFAULT_COORDINATOR_URL)}
                className="text-[#64748B] hover:text-[#101828] cursor-pointer shrink-0"
                aria-label="Copy coordinator URL"
              >
                {copiedKey === "coord" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            {onChangeCoordinator && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setCoordInput(LOCAL_COORDINATOR_URL);
                    onChangeCoordinator(LOCAL_COORDINATOR_URL);
                  }}
                  className="whitespace-nowrap rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-mono font-semibold text-[#475467] hover:bg-[#F8FAFC] hover:text-[#101828] cursor-pointer"
                >
                  Use Local (:4000)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCoordInput("");
                    onChangeCoordinator(null);
                  }}
                  className="whitespace-nowrap rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-mono font-semibold text-[#475467] hover:bg-[#F8FAFC] hover:text-[#101828] cursor-pointer"
                >
                  Use Hosted Default
                </button>
                <span className="font-mono text-[#98A2B3] truncate">{coordinatorDisplay}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1.5">
                Active Room ID
              </label>
              <div className="flex items-center justify-between rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-3 py-2">
                <span className="font-mono text-xs text-[#101828] truncate">{roomDisplay}</span>
                <button
                  type="button"
                  onClick={() => copyValue("room", roomDisplay)}
                  className="text-[#64748B] hover:text-[#101828] cursor-pointer shrink-0"
                  aria-label="Copy room ID"
                >
                  {copiedKey === "room" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1.5">
                Room Authentication Secret
              </label>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-3 py-2">
                <span className="font-mono text-xs text-[#101828] truncate">
                  {showToken ? tokenDisplay : "••••••••••••••••••••"}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowToken((v) => !v)}
                    className="text-[#64748B] hover:text-[#101828] cursor-pointer"
                    aria-label={showToken ? "Hide secret" : "Show secret"}
                  >
                    {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyValue("token", tokenDisplay)}
                    className="text-[#64748B] hover:text-[#101828] cursor-pointer"
                    aria-label="Copy secret"
                  >
                    {copiedKey === "token" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Runtime & Telemetry Preferences */}
      <section className="py-6 space-y-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#101828]">Runtime &amp; Telemetry Preferences</h2>
          <p className="hidden md:block text-xs text-[#64748B]">
            Control live polling behavior, cryptographic manifest verification, and hardware probes.
          </p>
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-xs font-bold text-[#101828]">Live Telemetry Polling</p>
              <p className="text-[11px] text-[#64748B]">Sync workers, rooms, and job progress automatically</p>
            </div>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              aria-label="Toggle Live Telemetry Polling"
              className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors cursor-pointer ${
                autoRefresh ? "bg-[#153026]" : "bg-[#CBD5E1]"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full transition-transform ${
                  autoRefresh ? "translate-x-5 bg-[#B9F046]" : "translate-x-0 bg-white"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-xs font-bold text-[#101828]">HMAC-SHA256 Manifest Signing</p>
              <p className="text-[11px] text-[#64748B]">Verify every task payload before worker execution</p>
            </div>
            <button
              type="button"
              onClick={() => setHmacStrict((v) => !v)}
              aria-label="Toggle HMAC-SHA256 Manifest Signing"
              className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors cursor-pointer ${
                hmacStrict ? "bg-[#153026]" : "bg-[#CBD5E1]"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full transition-transform ${
                  hmacStrict ? "translate-x-5 bg-[#B9F046]" : "translate-x-0 bg-white"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-xs font-bold text-[#101828]">Include GPU Probes (--gpu)</p>
              <p className="text-[11px] text-[#64748B]">Expose nvidia-smi / ROCm / Metal capabilities in TUI</p>
            </div>
            <button
              type="button"
              onClick={() => setGpuOptIn((v) => !v)}
              aria-label="Toggle GPU Probes"
              className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors cursor-pointer ${
                gpuOptIn ? "bg-[#153026]" : "bg-[#CBD5E1]"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full transition-transform ${
                  gpuOptIn ? "translate-x-5 bg-[#B9F046]" : "translate-x-0 bg-white"
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Saved Compute Rooms */}
      <section className="py-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#101828]">Saved Compute Rooms</h2>
            <p className="hidden md:block text-xs text-[#64748B]">
              Sync room IDs and coordinator endpoints to your Sharedots account across browsers.
            </p>
          </div>
          <button
            type="button"
            disabled={isSavingRoom}
            onClick={handleSaveCurrentRoom}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#153026] px-3 py-1.5 text-xs font-bold text-[#B9F046] hover:bg-[#1e4235] transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>{isSavingRoom ? "Saving..." : `Save "${roomDisplay}"`}</span>
          </button>
        </div>

        {roomSyncMsg && (
          <p className="text-xs font-mono text-[#475467]">{roomSyncMsg}</p>
        )}

        <div>
          {savedRooms.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-1">
              No saved rooms yet. Click Save to bookmark your active coordinator and room.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] border-t border-b border-[#F1F5F9]">
              {savedRooms.map((r) => (
                <div
                  key={r.roomId}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-[#101828] truncate">
                      {r.roomId}
                    </div>
                    <div className="font-mono text-[11px] text-[#64748B] truncate">
                      {r.coordinatorUrl}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onChangeCoordinator && (
                      <button
                        type="button"
                        onClick={() => {
                          setCoordInput(r.coordinatorUrl);
                          onChangeCoordinator(r.coordinatorUrl);
                        }}
                        className="rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#101828] hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        Use
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteRoom(r.roomId)}
                      className="text-[#94A3B8] hover:text-rose-600 p-1 cursor-pointer"
                      aria-label={`Remove saved room ${r.roomId}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
