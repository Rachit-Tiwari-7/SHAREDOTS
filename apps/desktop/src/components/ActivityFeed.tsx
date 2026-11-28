import { Activity, CheckCircle2, Clock, Cpu, HardDrive, Server, Terminal } from "lucide-react";

export interface ActivityEvent {
  id: string;
  ts: string;
  level: "info" | "ok" | "warn" | "err";
  text: string;
}

interface Props {
  isRunning: boolean;
  cpuUsagePct: number;
  memoryUsedMb: number;
  memoryTotalGb: number;
  completedTasks: number;
  uptimeSec: number;
  hostname: string;
  osLabel: string;
  cpuModel: string;
  workerId?: string;
  runtimes: string[];
  events: ActivityEvent[];
}

export function ActivityFeed({
  isRunning,
  cpuUsagePct,
  memoryUsedMb,
  memoryTotalGb,
  completedTasks,
  uptimeSec,
  hostname,
  osLabel,
  cpuModel,
  workerId,
  runtimes,
  events,
}: Props) {
  const formatUptime = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${s}s`;
    return `${s}s`;
  };

  const ramUsedGb = memoryUsedMb / 1024;
  const ramPct = Math.min(100, Math.round((ramUsedGb / Math.max(1, memoryTotalGb)) * 100));
  const clampedCpu = Math.min(100, Math.max(0, cpuUsagePct));

  const levelColor = {
    info: "text-zinc-400",
    ok: "text-emerald-400",
    warn: "text-amber-300",
    err: "text-rose-400",
  };

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Live Node Telemetry */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111114] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-[#CF9FFF]" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Live Node Telemetry
            </h2>
          </div>
          <span className="font-mono text-[10px] text-zinc-500">
            {isRunning ? "2s poll · active" : "2s poll · host idle"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-white/[0.06] bg-[#09090B]/80 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3 w-3 text-zinc-500" />
                CPU Load
              </span>
              <span className="font-mono font-semibold text-zinc-100">
                {clampedCpu.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-[#CF9FFF] transition-all duration-300"
                style={{ width: `${clampedCpu}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-[#09090B]/80 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5">
                <HardDrive className="h-3 w-3 text-zinc-500" />
                Host RAM
              </span>
              <span className="font-mono font-semibold text-zinc-100">
                {ramUsedGb.toFixed(1)} GB
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-zinc-200 transition-all duration-300"
                style={{ width: `${ramPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-[#09090B]/80 p-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Tasks
            </span>
            <span className="font-mono text-sm font-semibold text-zinc-100">
              {completedTasks}
            </span>
          </div>

          <div className="rounded-lg border border-white/[0.06] bg-[#09090B]/80 p-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              Uptime
            </span>
            <span className="font-mono text-sm font-semibold text-zinc-100">
              {formatUptime(uptimeSec)}
            </span>
          </div>
        </div>

        {/* Host Identity & Runtimes */}
        <div className="rounded-lg border border-white/[0.06] bg-[#09090B]/60 p-3 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-zinc-500">
              <Server className="h-3 w-3" /> Host
            </span>
            <span className="truncate font-mono text-zinc-300">
              {hostname} · {osLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-zinc-500">CPU</span>
            <span className="truncate font-mono text-zinc-300" title={cpuModel}>
              {cpuModel}
            </span>
          </div>
          {workerId && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">Node ID</span>
              <span className="truncate font-mono text-[#CF9FFF]">{workerId}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-zinc-500">Runtimes</span>
            <div className="flex flex-wrap justify-end gap-1">
              {(runtimes.length > 0 ? runtimes : ["python", "wasm"]).map((rt) => (
                <span
                  key={rt}
                  className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
                >
                  {rt}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Node Event Log */}
      <section className="flex flex-1 flex-col rounded-xl border border-white/[0.08] bg-[#111114] p-4 min-h-[160px]">
        <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-200">
            <Terminal className="h-3.5 w-3.5 text-zinc-400" />
            Node Activity
          </span>
          <span className="font-mono text-[10px] text-zinc-500">{events.length} events</span>
        </div>

        <div className="mt-2.5 flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]">
          {events.map((ev) => (
            <div key={ev.id} className="flex items-start gap-2 leading-relaxed">
              <span className="shrink-0 text-zinc-600">{ev.ts}</span>
              <span className={`${levelColor[ev.level]} break-words`}>{ev.text}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
