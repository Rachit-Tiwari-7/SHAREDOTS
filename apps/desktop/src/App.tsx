import { useCallback, useEffect, useState } from "react";
import { ActivityFeed, type ActivityEvent } from "./components/ActivityFeed";
import { JoinModal } from "./components/JoinModal";
import { ResourceSliders } from "./components/ResourceSliders";
import { StatusHeader } from "./components/StatusHeader";

interface WorkerStatus {
  is_running: boolean;
  is_paused: boolean;
  worker_id?: string;
  coordinator_url?: string;
  room_id?: string;
  cpu_usage: number;
  memory_used_bytes: number;
  memory_total_bytes: number;
}

interface HostInfo {
  hostname: string;
  os: string;
  arch: string;
  cpu_cores: number;
  cpu_model: string;
  memory_total_bytes: number;
  gpu_models: string[];
  supported_runtimes: string[];
  python_version?: string | null;
  numpy_version?: string | null;
}

function nowTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

async function tauriInvoke<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  if (
    typeof window !== "undefined" &&
    (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__
  ) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<T>(cmd, args);
  }
  if (cmd === "get_worker_status") {
    return {
      is_running: false,
      is_paused: false,
      cpu_usage: 14.2,
      memory_used_bytes: 6.4 * 1024 ** 3,
      memory_total_bytes: 16 * 1024 ** 3,
    } as unknown as T;
  }
  if (cmd === "get_host_info") {
    return {
      hostname: "local-workstation",
      os: "windows",
      arch: "x86_64",
      cpu_cores: 16,
      cpu_model: "Intel Core i7",
      memory_total_bytes: 16 * 1024 ** 3,
      gpu_models: [],
      supported_runtimes: ["python", "wasm"],
    } as unknown as T;
  }
  return {} as T;
}

export function App() {
  const [status, setStatus] = useState<WorkerStatus>({
    is_running: false,
    is_paused: false,
    cpu_usage: 0,
    memory_used_bytes: 0,
    memory_total_bytes: 16 * 1024 ** 3,
  });

  const [hostInfo, setHostInfo] = useState<HostInfo>({
    hostname: "Detecting...",
    os: "windows",
    arch: "x64",
    cpu_cores: 8,
    cpu_model: "Probing hardware...",
    memory_total_bytes: 16 * 1024 ** 3,
    gpu_models: [],
    supported_runtimes: ["python", "wasm"],
  });

  const [cpuLimit, setCpuLimit] = useState<number>(50);
  const [memLimitGb, setMemLimitGb] = useState<number>(8);
  const [gpuEnabled, setGpuEnabled] = useState<boolean>(false);
  const [showSwitchModal, setShowSwitchModal] = useState<boolean>(false);
  const [uptimeSec, setUptimeSec] = useState<number>(0);
  const [completedTasks] = useState<number>(0);
  const [events, setEvents] = useState<ActivityEvent[]>([
    { id: "init", ts: nowTime(), level: "info", text: "Sharedots Desktop initialized · probing host hardware" },
  ]);

  const pushEvent = useCallback((level: ActivityEvent["level"], text: string) => {
    setEvents((prev) => [
      { id: `${Date.now()}-${Math.random()}`, ts: nowTime(), level, text },
      ...prev.slice(0, 29),
    ]);
  }, []);

  // Discover real host hardware once on startup
  useEffect(() => {
    let active = true;
    tauriInvoke<HostInfo>("get_host_info")
      .then((info) => {
        if (!active || !info || !info.hostname) return;
        setHostInfo(info);
        const totalGb = Math.max(2, Math.round(info.memory_total_bytes / 1024 ** 3));
        setMemLimitGb(Math.max(1, Math.round(totalGb / 2)));
        pushEvent(
          "ok",
          `Host ready: ${info.cpu_cores} cores · ${totalGb} GB RAM · [${info.supported_runtimes.join(", ")}]`
        );
      })
      .catch(() => {
        // fallback defaults
      });
    return () => {
      active = false;
    };
  }, [pushEvent]);

  // Poll live telemetry every 2s
  useEffect(() => {
    let active = true;
    const fetchStatus = async () => {
      try {
        const res = await tauriInvoke<WorkerStatus>("get_worker_status");
        if (active && res) {
          setStatus(res);
          if (res.is_running && !res.is_paused) {
            setUptimeSec((prev) => prev + 2);
          }
        }
      } catch {
        // ignore transient poll error
      }
    };

    void fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleTogglePause = async () => {
    const nextPaused = !status.is_paused;
    await tauriInvoke("toggle_pause", { paused: nextPaused });
    setStatus((prev) => ({ ...prev, is_paused: nextPaused }));
    pushEvent(nextPaused ? "warn" : "ok", nextPaused ? "Compute contribution paused" : "Compute contribution resumed");
  };

  const handleJoin = async (inviteCodeOrUrl: string) => {
    await tauriInvoke("join_room", { inviteCodeOrUrl });
    setUptimeSec(0);
    const refreshed = await tauriInvoke<WorkerStatus>("get_worker_status");
    setStatus(refreshed);
    pushEvent("ok", `Joined mesh room ${refreshed.room_id ? `#${refreshed.room_id}` : ""}`);
  };

  const handleDisconnect = async () => {
    await tauriInvoke("disconnect_room");
    setUptimeSec(0);
    setStatus((prev) => ({
      ...prev,
      is_running: false,
      is_paused: false,
      room_id: undefined,
      coordinator_url: undefined,
    }));
    pushEvent("warn", "Disconnected from compute room");
  };

  const applyLimits = async (nextCpu: number, nextMemGb: number, nextGpu: boolean) => {
    await tauriInvoke("update_limits", {
      cpuLimit: nextCpu,
      memoryLimitMb: nextMemGb * 1024,
      gpu: nextGpu,
    });
  };

  const handleCpuChange = async (pct: number) => {
    setCpuLimit(pct);
    await applyLimits(pct, memLimitGb, gpuEnabled);
    pushEvent("info", `CPU allocation set to ${pct}%`);
  };

  const handleMemChange = async (gb: number) => {
    setMemLimitGb(gb);
    await applyLimits(cpuLimit, gb, gpuEnabled);
  };

  const handleGpuChange = async (enabled: boolean) => {
    setGpuEnabled(enabled);
    await applyLimits(cpuLimit, memLimitGb, enabled);
    pushEvent("info", `GPU acceleration ${enabled ? "enabled" : "disabled"}`);
  };

  const totalCores = hostInfo.cpu_cores || 8;
  const totalMemGb = Math.max(
    2,
    Math.round((status.memory_total_bytes || hostInfo.memory_total_bytes) / 1024 ** 3) || 16
  );
  const memoryUsedMb = Math.round(status.memory_used_bytes / 1024 ** 2);

  return (
    <div className="flex h-screen w-full flex-col bg-[#09090B] text-zinc-100">
      <StatusHeader
        isRunning={status.is_running}
        isPaused={status.is_paused}
        roomId={status.room_id}
        coordinatorUrl={status.coordinator_url}
        onTogglePause={handleTogglePause}
        onDisconnect={handleDisconnect}
        onOpenSwitchRoom={() => setShowSwitchModal(true)}
      />

      <main className="flex-1 overflow-y-auto px-5 py-4">
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-4 md:grid-cols-12 h-full">
          {/* Left Workspace: Connection & Resource Guardrails */}
          <div className="flex flex-col gap-4 md:col-span-7">
            <JoinModal
              isRunning={status.is_running}
              roomId={status.room_id}
              coordinatorUrl={status.coordinator_url}
              onJoin={handleJoin}
            />

            <ResourceSliders
              cpuLimit={cpuLimit}
              memLimitGb={memLimitGb}
              gpuEnabled={gpuEnabled}
              totalCores={totalCores}
              totalMemGb={totalMemGb}
              gpuModels={hostInfo.gpu_models}
              onChangeCpu={handleCpuChange}
              onChangeMem={handleMemChange}
              onToggleGpu={handleGpuChange}
            />
          </div>

          {/* Right Workspace: Live Telemetry & Activity Console */}
          <div className="md:col-span-5">
            <ActivityFeed
              isRunning={status.is_running}
              cpuUsagePct={status.cpu_usage}
              memoryUsedMb={memoryUsedMb}
              memoryTotalGb={totalMemGb}
              completedTasks={completedTasks}
              uptimeSec={uptimeSec}
              hostname={hostInfo.hostname}
              osLabel={`${hostInfo.os}/${hostInfo.arch}`}
              cpuModel={hostInfo.cpu_model}
              workerId={status.worker_id}
              runtimes={hostInfo.supported_runtimes}
              events={events}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.06] bg-[#0B0B0E] px-5 py-2 text-[11px] text-zinc-500">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between">
          <span className="font-mono">
            Sharedots Worker Daemon · {hostInfo.python_version ? `Python ${hostInfo.python_version}` : "Python/WASI"}
            {hostInfo.numpy_version ? ` · NumPy ${hostInfo.numpy_version}` : ""}
          </span>
          <span className="font-mono text-zinc-400">
            Limits: {cpuLimit}% CPU · {memLimitGb} GB RAM · {gpuEnabled ? "GPU On" : "CPU/WASI"}
          </span>
        </div>
      </footer>

      {showSwitchModal && (
        <JoinModal
          isModal
          isRunning={status.is_running}
          roomId={status.room_id}
          coordinatorUrl={status.coordinator_url}
          onClose={() => setShowSwitchModal(false)}
          onJoin={handleJoin}
        />
      )}
    </div>
  );
}

export default App;
