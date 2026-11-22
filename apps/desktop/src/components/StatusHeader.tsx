import { Pause, Play, Power, ShieldCheck } from "lucide-react";

interface Props {
  isRunning: boolean;
  isPaused: boolean;
  workerId?: string;
  coordinatorUrl?: string;
  roomId?: string;
  onTogglePause: () => void;
  onOpenJoin: () => void;
}

export function StatusHeader({
  isRunning,
  isPaused,
  workerId,
  roomId,
  onTogglePause,
  onOpenJoin,
}: Props) {
  let statusBadge = "bg-rose-500/20 text-rose-300 border-rose-500/40";
  let statusText = "DISCONNECTED";
  let dotColor = "bg-rose-400";

  if (isRunning) {
    if (isPaused) {
      statusBadge = "bg-amber-500/20 text-amber-300 border-amber-500/40";
      statusText = "PAUSED";
      dotColor = "bg-amber-400";
    } else {
      statusBadge = "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
      statusText = "CONTRIBUTING";
      dotColor = "bg-emerald-400";
    }
  }

  return (
    <div className="border-b border-slate-800 bg-navy-900 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-blue-500/40 bg-blue-500/10 font-mono text-xs font-bold text-blue-400">
            SD
          </div>
          <div>
            <div className="text-xs font-bold tracking-tight text-white flex items-center gap-1.5">
              <span>Sharedots Mesh</span>
              {isRunning && (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              )}
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              {roomId ? `Room: #${roomId}` : "No active room"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${statusBadge}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${dotColor} ${isRunning && !isPaused ? "animate-pulse" : ""}`}
            />
            {statusText}
          </span>

          {isRunning ? (
            <button
              type="button"
              onClick={onTogglePause}
              className="flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-navy-850 text-slate-300 hover:border-slate-500 hover:text-white"
              title={isPaused ? "Resume Compute" : "Pause Compute"}
            >
              {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenJoin}
              className="flex items-center gap-1 rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-blue-500"
            >
              <Power className="h-2.5 w-2.5" />
              Join
            </button>
          )}
        </div>
      </div>

      {workerId && (
        <div className="mt-2 text-[10px] font-mono text-slate-500 truncate">
          Node ID: {workerId}
        </div>
      )}
    </div>
  );
}
