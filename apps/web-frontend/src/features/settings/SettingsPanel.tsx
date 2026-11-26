"use client";

import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface Props {
  online: boolean;
  cliRoomId: string | null;
  cliToken: string | null;
  cliCoordinator: string | null;
  onChangeCoordinator?: (url: string | null) => void;
  onEnterGalaxy: () => void;
}

export function SettingsPanel({
  online,
  cliRoomId,
  cliToken,
  cliCoordinator,
  onChangeCoordinator,
  onEnterGalaxy,
}: Props) {
  const [showToken, setShowToken] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [coordInput, setCoordInput] = useState(cliCoordinator || "");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [hmacStrict, setHmacStrict] = useState(true);
  const [gpuOptIn, setGpuOptIn] = useState(false);

  const coordinatorDisplay = cliCoordinator || "https://sharedots.onrender.com (default)";
  const roomDisplay = cliRoomId || "default-room";
  const tokenDisplay = cliToken || "not-configured";

  const copyValue = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-[#101828]">Mesh &amp; Control Plane Settings</h1>
            <p className="text-xs text-[#64748B]">
              Coordinator endpoint metadata, room credentials, and telemetry preferences.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
            online
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-500" : "bg-rose-500"}`} />
          {online ? "Coordinator Connected" : "Coordinator Offline"}
        </span>
      </div>

      {/* Grid: Coordinator Endpoint + Security */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Coordinator & Room Credentials */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
            <Globe className="h-4 w-4 text-[#153026]" />
            <h2 className="text-xs font-extrabold text-[#101828]">Active Coordinator &amp; Room</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Coordinator URL
              </label>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F9FAFB] px-3 py-2">
                <input
                  type="text"
                  value={coordInput}
                  onChange={(e) => setCoordInput(e.target.value)}
                  placeholder="https://sharedots.onrender.com"
                  className="w-full bg-transparent font-mono text-xs text-[#101828] outline-none"
                />
                {onChangeCoordinator && (
                  <button
                    type="button"
                    onClick={() => onChangeCoordinator(coordInput || null)}
                    className="shrink-0 rounded bg-[#153026] px-2.5 py-1 text-[10px] font-bold text-[#B9F046] hover:bg-[#1e4235] cursor-pointer"
                  >
                    Apply
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => copyValue("coord", cliCoordinator || "https://sharedots.onrender.com")}
                  className="text-[#64748B] hover:text-[#101828] cursor-pointer"
                >
                  {copiedKey === "coord" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              {onChangeCoordinator && (
                <div className="mt-1.5 flex items-center gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      setCoordInput("http://localhost:4000");
                      onChangeCoordinator("http://localhost:4000");
                    }}
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono font-bold text-[#475467] hover:text-[#101828] cursor-pointer"
                  >
                    Use Local (:4000)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCoordInput("");
                      onChangeCoordinator(null);
                    }}
                    className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono font-bold text-[#475467] hover:text-[#101828] cursor-pointer"
                  >
                    Use Hosted Default
                  </button>
                  <span className="ml-auto font-mono text-[#98A2B3] truncate">{coordinatorDisplay}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Active Room ID
              </label>
              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F9FAFB] px-3 py-2">
                <span className="font-mono text-xs text-[#101828] truncate">{roomDisplay}</span>
                <button
                  type="button"
                  onClick={() => copyValue("room", roomDisplay)}
                  className="text-[#64748B] hover:text-[#101828] cursor-pointer"
                >
                  {copiedKey === "room" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Room Authentication Secret
              </label>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F9FAFB] px-3 py-2">
                <span className="font-mono text-xs text-[#101828] truncate">
                  {showToken ? tokenDisplay : "••••••••••••••••••••••••"}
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

        {/* Runtime & Security Toggles */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
            <ShieldCheck className="h-4 w-4 text-[#153026]" />
            <h2 className="text-xs font-extrabold text-[#101828]">Runtime &amp; Telemetry Preferences</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-[#F1F5F9] p-3">
              <div>
                <p className="text-xs font-bold text-[#101828]">Live Telemetry Polling</p>
                <p className="text-[11px] text-[#64748B]">Sync workers, rooms, and job progress automatically</p>
              </div>
              <button
                type="button"
                onClick={() => setAutoRefresh((v) => !v)}
                className={`h-6 w-11 rounded-full p-0.5 transition-colors cursor-pointer ${
                  autoRefresh ? "bg-[#153026]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-[#B9F046] transition-transform ${
                    autoRefresh ? "translate-x-5" : "translate-x-0 bg-white"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#F1F5F9] p-3">
              <div>
                <p className="text-xs font-bold text-[#101828]">HMAC-SHA256 Manifest Signing</p>
                <p className="text-[11px] text-[#64748B]">Verify every task payload before worker execution</p>
              </div>
              <button
                type="button"
                onClick={() => setHmacStrict((v) => !v)}
                className={`h-6 w-11 rounded-full p-0.5 transition-colors cursor-pointer ${
                  hmacStrict ? "bg-[#153026]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-[#B9F046] transition-transform ${
                    hmacStrict ? "translate-x-5" : "translate-x-0 bg-white"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#F1F5F9] p-3">
              <div>
                <p className="text-xs font-bold text-[#101828]">Include GPU Probes (--gpu)</p>
                <p className="text-[11px] text-[#64748B]">Expose nvidia-smi / ROCm / Metal capabilities in TUI</p>
              </div>
              <button
                type="button"
                onClick={() => setGpuOptIn((v) => !v)}
                className={`h-6 w-11 rounded-full p-0.5 transition-colors cursor-pointer ${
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
        </div>
      </div>

      {/* Account Security & Quick Actions */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F2F4F7] text-[#101828]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-[#101828]">Account MFA &amp; Active Sessions</h3>
              <p className="text-[11px] text-[#64748B]">Manage 2FA authenticator &amp; revoke web sessions</p>
            </div>
          </div>
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F9FAFB]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Manage
          </Link>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-[#101828]">Interactive Galaxy Topology</h3>
              <p className="text-[11px] text-[#64748B]">Launch full-screen 2D/3D mesh node visualizer</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEnterGalaxy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B9F046] hover:bg-[#a9e235] px-3 py-1.5 text-xs font-extrabold text-[#0A0B0D] transition-colors cursor-pointer"
          >
            Launch Galaxy
          </button>
        </div>
      </div>
    </div>
  );
}
