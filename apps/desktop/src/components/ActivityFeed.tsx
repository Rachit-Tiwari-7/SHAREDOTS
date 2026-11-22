import { Activity, CheckCircle } from "lucide-react";

interface Props {
  cpuUsagePct: number;
  memoryUsedMb: number;
  completedTasks: number;
  uptimeSec: number;
}

export function ActivityFeed({
  cpuUsagePct,
  memoryUsedMb,
  completedTasks,
  uptimeSec,
}: Props) {
  const formatUptime = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${s}s`;
    return `${s}s`;
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-navy-900 p-4 text-xs space-y-3">
      <div className="font-semibold text-slate-200 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-blue-400" />
          Live Node Telemetry
        </span>
        <span className="text-[10px] text-slate-500 font-mono">
          Uptime: {formatUptime(uptimeSec)}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded border border-slate-800 bg-navy-950 p-2">
          <div className="text-[10px] text-slate-400">Current Load</div>
          <div className="text-sm font-bold font-mono text-blue-400 mt-0.5">
            {cpuUsagePct.toFixed(1)}%
          </div>
        </div>

        <div className="rounded border border-slate-800 bg-navy-950 p-2">
          <div className="text-[10px] text-slate-400">RAM Used</div>
          <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">
            {memoryUsedMb > 1024
              ? `${(memoryUsedMb / 1024).toFixed(1)} GB`
              : `${memoryUsedMb} MB`}
          </div>
        </div>

        <div className="rounded border border-slate-800 bg-navy-950 p-2">
          <div className="text-[10px] text-slate-400">Tasks Completed</div>
          <div className="text-sm font-bold font-mono text-purple-400 mt-0.5 flex items-center justify-center gap-1">
            <CheckCircle className="h-3 w-3" />
            {completedTasks}
          </div>
        </div>
      </div>
    </div>
  );
}
