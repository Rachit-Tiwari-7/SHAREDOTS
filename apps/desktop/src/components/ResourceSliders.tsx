import { Cpu, HardDrive, Zap } from "lucide-react";

interface Props {
  cpuLimit: number; // 25, 50, 75, 100
  memLimitGb: number;
  gpuEnabled: boolean;
  totalCores: number;
  totalMemGb: number;
  onChangeCpu: (pct: number) => void;
  onChangeMem: (gb: number) => void;
  onToggleGpu: (enabled: boolean) => void;
}

export function ResourceSliders({
  cpuLimit,
  memLimitGb,
  gpuEnabled,
  totalCores,
  totalMemGb,
  onChangeCpu,
  onChangeMem,
  onToggleGpu,
}: Props) {
  const allocatedCores = Math.max(1, Math.round((totalCores * cpuLimit) / 100));

  return (
    <div className="space-y-4 rounded-lg border border-slate-800 bg-navy-900 p-4 text-xs">
      <div className="font-semibold text-slate-200 flex items-center justify-between">
        <span>Hardware Contribution Limits</span>
        <span className="font-mono text-[10px] text-slate-400">
          Host: {totalCores} Cores · {totalMemGb} GB RAM
        </span>
      </div>

      {/* CPU Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-slate-300">
          <span className="flex items-center gap-1.5 font-medium">
            <Cpu className="h-3.5 w-3.5 text-blue-400" />
            CPU Allocation
          </span>
          <span className="font-mono text-blue-400 font-bold">
            {cpuLimit}% ({allocatedCores} Cores)
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => onChangeCpu(pct)}
              className={`rounded py-1 text-[10px] font-mono font-medium transition ${
                cpuLimit === pct
                  ? "bg-blue-600 text-white"
                  : "border border-slate-800 bg-navy-950 text-slate-400 hover:text-slate-200"
              }`}
            >
              {pct}% {pct === 25 ? "Eco" : pct === 50 ? "Balanced" : pct === 75 ? "Perf" : "Max"}
            </button>
          ))}
        </div>
      </div>

      {/* RAM Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-slate-300">
          <span className="flex items-center gap-1.5 font-medium">
            <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
            RAM Limit
          </span>
          <span className="font-mono text-emerald-400 font-bold">
            {memLimitGb} GB of {totalMemGb} GB
          </span>
        </div>
        <input
          type="range"
          min="1"
          max={totalMemGb}
          step="1"
          value={memLimitGb}
          onChange={(e) => onChangeMem(Number(e.target.value))}
          className="w-full accent-emerald-500"
        />
      </div>

      {/* GPU Toggle */}
      <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
        <div className="flex items-center gap-1.5 text-slate-300">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <div>
            <div className="font-medium">Share GPU Acceleration</div>
            <div className="text-[10px] text-slate-500">Enable for WASM SIMD & OCI models</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleGpu(!gpuEnabled)}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
            gpuEnabled ? "bg-blue-600" : "bg-slate-700"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
              gpuEnabled ? "translate-x-4" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
}
