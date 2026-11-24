import { useEffect, useState } from "react";
import { ActivityFeed } from "./components/ActivityFeed";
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

// Safe invoke helper that works both in native Tauri webview and browser dev server
async function tauriInvoke<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  if (typeof window !== "undefined" && (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<T>(cmd, args);
  }
  // Mock fallback for browser / development preview
  console.log(`[Tauri Mock] Invoke: ${cmd}`, args);
  if (cmd === "get_worker_status") {
    return {
      is_running: true,
      is_paused: false,
      worker_id: "w-desktop-mock",
      coordinator_url: "https://sharedots.onrender.com",
      room_id: "mesh-alpha",
      cpu_usage: 18.4,
      memory_used_bytes: 4 * 1024 ** 3,
      memory_total_bytes: 16 * 1024 ** 3,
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

  const [cpuLimit, setCpuLimit] = useState<number>(50);
  const [memLimitGb, setMemLimitGb] = useState<number>(8);
  const [gpuEnabled, setGpuEnabled] = useState<boolean>(false);
  const [showJoinModal, setShowJoinModal] = useState<boolean>(false);
  const [uptimeSec, setUptimeSec] = useState<number>(0);
  const [completedTasks] = useState<number>(0);

  // Poll metrics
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
        // ignore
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
  };

  const handleJoin = async (inviteCodeOrUrl: string) => {
    await tauriInvoke("join_room", { inviteCodeOrUrl });
    setStatus((prev) => ({
      ...prev,
      is_running: true,
      is_paused: false,
    }));
  };

  const handleCpuChange = async (pct: number) => {
    setCpuLimit(pct);
    await tauriInvoke("update_limits", {
      cpuLimit: pct,
      memoryLimitMb: memLimitGb * 1024,
      gpu: gpuEnabled,
    });
  };

  const handleMemChange = async (gb: number) => {
    setMemLimitGb(gb);
    await tauriInvoke("update_limits", {
      cpuLimit,
      memoryLimitMb: gb * 1024,
      gpu: gpuEnabled,
    });
  };

  const handleGpuChange = async (enabled: boolean) => {
    setGpuEnabled(enabled);
    await tauriInvoke("update_limits", {
      cpuLimit,
      memoryLimitMb: memLimitGb * 1024,
      gpu: enabled,
    });
  };

  const totalCores = 16;
  const totalMemGb = Math.round(status.memory_total_bytes / (1024 ** 3)) || 16;
  const memoryUsedMb = Math.round(status.memory_used_bytes / (1024 ** 2));

  return (
    <div className="flex h-screen w-full flex-col bg-navy-950 text-slate-100">
      <StatusHeader
        isRunning={status.is_running}
        isPaused={status.is_paused}
        workerId={status.worker_id}
        coordinatorUrl={status.coordinator_url}
        roomId={status.room_id}
        onTogglePause={handleTogglePause}
        onOpenJoin={() => setShowJoinModal(true)}
      />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <ResourceSliders
          cpuLimit={cpuLimit}
          memLimitGb={memLimitGb}
          gpuEnabled={gpuEnabled}
          totalCores={totalCores}
          totalMemGb={totalMemGb}
          onChangeCpu={handleCpuChange}
          onChangeMem={handleMemChange}
          onToggleGpu={handleGpuChange}
        />

        <ActivityFeed
          cpuUsagePct={status.cpu_usage}
          memoryUsedMb={memoryUsedMb}
          completedTasks={completedTasks}
          uptimeSec={uptimeSec}
        />
      </div>

      <div className="border-t border-slate-800/80 bg-navy-900/60 px-4 py-2 text-[10px] text-slate-500 flex justify-between">
        <span>Sharedots Companion v0.1.0</span>
        <button
          type="button"
          onClick={() => setShowJoinModal(true)}
          className="hover:text-blue-400"
        >
          {status.is_running ? "Switch Room" : "Join Room"}
        </button>
      </div>

      <JoinModal
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoin={handleJoin}
      />
    </div>
  );
}

export default App;
