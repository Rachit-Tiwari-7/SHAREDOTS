import { Pause, Play, PowerOff, RefreshCw } from "lucide-react";
import appIcon from "../assets/sharedots-icon.png";

interface Props {
  isRunning: boolean;
  isPaused: boolean;
  roomId?: string;
  coordinatorUrl?: string;
  onTogglePause: () => void;
  onDisconnect: () => void;
  onOpenSwitchRoom: () => void;
}

export function StatusHeader({
  isRunning,
  isPaused,
  roomId,
  coordinatorUrl,
  onTogglePause,
  onDisconnect,
  onOpenSwitchRoom,
}: Props) {
  let badgeClass = "border-zinc-700/80 bg-zinc-900/90 text-zinc-400";
  let dotClass = "bg-zinc-500";
  let statusLabel = "STANDBY";

  if (isRunning) {
    if (isPaused) {
      badgeClass = "border-amber-500/30 bg-amber-500/10 text-amber-300";
      dotClass = "bg-amber-400";
      statusLabel = "PAUSED";
    } else {
      badgeClass = "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
      dotClass = "bg-emerald-400";
      statusLabel = "CONTRIBUTING";
    }
  }

  return (
    <header className="border-b border-white/[0.08] bg-[#0B0B0E] px-5 py-3.5">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={appIcon}
            alt="Sharedots"
            className="h-8 w-8 rounded-lg border border-white/10 object-cover shadow-sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
                Sharedots Desktop
              </h1>
              <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                v0.1.0
              </span>
            </div>
            <p className="truncate font-mono text-[11px] text-zinc-500">
              {isRunning && roomId
                ? `Room #${roomId}${coordinatorUrl ? ` · ${coordinatorUrl.replace(/^https?:\/\//, "")}` : ""}`
                : "Worker Node Standby · Ready to join a compute room"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium tracking-wide ${badgeClass}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${dotClass} ${
                isRunning && !isPaused ? "animate-pulse" : ""
              }`}
            />
            {statusLabel}
          </span>

          {isRunning && (
            <>
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.08]"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3 w-3 text-[#CF9FFF]" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3 text-amber-300" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenSwitchRoom}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.04] text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
                title="Switch Compute Room"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 text-xs font-medium text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/20"
                title="Disconnect from Room"
              >
                <PowerOff className="h-3 w-3" />
                <span>Leave</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
