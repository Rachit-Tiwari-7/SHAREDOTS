import { Cpu, HardDrive, Sparkles } from "lucide-react";

interface Props {
  cpuLimit: number;
  memLimitGb: number;
  gpuEnabled: boolean;
  totalCores: number;
  totalMemGb: number;
  gpuModels: string[];
  onChangeCpu: (pct: number) => void;
  onChangeMem: (gb: number) => void;
  onToggleGpu: (enabled: boolean) => void;
}

const CPU_PRESETS = [
  { pct: 25, label: "25%", tag: "Eco" },
  { pct: 50, label: "50%", tag: "Balanced" },
  { pct: 75, label: "75%", tag: "Perf" },
  { pct: 100, label: "100%", tag: "Max" },
];

export function ResourceSliders({
  cpuLimit,
  memLimitGb,
  gpuEnabled,
  totalCores,
  totalMemGb,
  gpuModels,
  onChangeCpu,
  onChangeMem,
  onToggleGpu,
}: Props) {
  const allocatedCores = Math.max(1, Math.round((totalCores * cpuLimit) / 100));
  const memPct = Math.min(100, Math.max(5, Math.round((memLimitGb / Math.max(1, totalMemGb)) * 100)));

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#111114] p-5 space-y-5">
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Contribution Guardrails
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Hard CPU, memory, and GPU bounds enforced by the Rust worker sandbox
          </p>
        </div>
        <span className="rounded-md border border-white/[0.08] bg-[#09090B] px-2 py-1 font-mono text-[10px] text-zinc-400">
          {totalCores} Cores · {totalMemGb} GB Host
        </span>
      </div>

      {/* CPU Allocation */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 font-medium text-zinc-200">
            <Cpu className="h-3.5 w-3.5 text-[#CF9FFF]" />
            CPU Core Cap
          </span>
          <span className="font-mono text-xs text-zinc-300">
            <span className="text-[#CF9FFF] font-semibold">{cpuLimit}%</span>
            <span className="text-zinc-500"> ({allocatedCores} / {totalCores} cores)</span>
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {CPU_PRESETS.map((preset) => {
            const active = cpuLimit === preset.pct;
            return (
              <button
                key={preset.pct}
                type="button"
                onClick={() => onChangeCpu(preset.pct)}
                className={`flex flex-col items-center justify-center rounded-lg border py-2 transition ${
                  active
                    ? "border-[#CF9FFF]/60 bg-[#CF9FFF]/15 text-white shadow-[0_0_0_1px_rgba(207,159,255,0.2)]"
                    : "border-white/[0.07] bg-[#09090B]/70 text-zinc-400 hover:border-white/15 hover:text-zinc-200"
                }`}
              >
                <span className="font-mono text-xs font-semibold">{preset.label}</span>
                <span className={`text-[10px] ${active ? "text-[#E9D5FF]" : "text-zinc-500"}`}>
                  {preset.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* RAM Limit Slider */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 font-medium text-zinc-200">
            <HardDrive className="h-3.5 w-3.5 text-zinc-300" />
            Memory Limit
          </span>
          <span className="font-mono text-xs text-zinc-300">
            <span className="font-semibold text-zinc-100">{memLimitGb} GB</span>
            <span className="text-zinc-500"> / {totalMemGb} GB ({memPct}%)</span>
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={Math.max(2, totalMemGb)}
          step={1}
          value={Math.min(memLimitGb, Math.max(2, totalMemGb))}
          onChange={(e) => onChangeMem(Number(e.target.value))}
          className="sd-range w-full"
          style={{
            background: `linear-gradient(to right, #CF9FFF 0%, #A78BFA ${memPct}%, #27272A ${memPct}%, #27272A 100%)`,
          }}
        />
      </div>

      {/* GPU Toggle */}
      <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#09090B]/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03]">
            <Sparkles className={`h-3.5 w-3.5 ${gpuEnabled ? "text-[#CF9FFF]" : "text-zinc-500"}`} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-200">GPU Acceleration</div>
            <div className="truncate font-mono text-[10px] text-zinc-500">
              {gpuModels.length > 0
                ? gpuModels.join(" · ")
                : "CUDA / ROCm / Metal dispatch (auto-probe on join)"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleGpu(!gpuEnabled)}
          aria-pressed={gpuEnabled}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 focus:outline-none ${
            gpuEnabled
              ? "border-[#CF9FFF]/60 bg-[#A855F7]"
              : "border-white/15 bg-zinc-800"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
              gpuEnabled ? "translate-x-4" : "translate-x-0.5"
            } mt-[1px]`}
          />
        </button>
      </div>
    </section>
  );
}
