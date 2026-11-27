import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { getSharedotsHome } from "@sharedots/presets";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  DaemonInfo,
  DaemonLaunchOptions,
  DaemonStatus,
  DaemonSupervisor,
  buildDaemonArgs,
} from "../services/daemon-process.js";
import { useLogs } from "./LogContext.js";

export interface DaemonContextType {
  status: DaemonStatus;
  pid: number | null;
  workerId: string | null;
  startedAt: number | null;
  binaryPath: string | null;
  lastError: string | null;

  // Resource Controls
  cpuCores: number;
  maxCpuCores: number;
  ramLimitMb: number;
  maxRamMb: number;
  gpuEnabled: boolean;
  runtimes: {
    python: boolean;
    wasmtime: boolean;
    container: boolean;
  };
  cacheMaxMb: number;

  // Actions
  startDaemon: (roomConfig: { coordinator: string; roomId: string; token: string }) => Promise<DaemonInfo>;
  stopDaemon: () => Promise<void>;
  restartDaemon: (roomConfig: { coordinator: string; roomId: string; token: string }) => Promise<DaemonInfo>;
  detachDaemon: () => DaemonInfo;
  setCpuCores: (action: number | ((prev: number) => number)) => void;
  setRamLimitMb: (action: number | ((prev: number) => number)) => void;
  toggleGpu: () => void;
  toggleRuntime: (runtime: "python" | "wasmtime" | "container") => void;
  setCacheMaxMb: (mb: number) => void;

  // Display serialization
  serializedArgs: string[];
  serializedArgsString: string;
}

const DaemonContext = createContext<DaemonContextType | null>(null);

export const DaemonProvider: React.FC<{
  children: React.ReactNode;
  supervisor?: DaemonSupervisor;
}> = ({ children, supervisor: injectedSupervisor }) => {
  const { addLog } = useLogs();
  const supervisorRef = useRef<DaemonSupervisor>(injectedSupervisor || new DaemonSupervisor());
  const supervisor = supervisorRef.current;

  const [daemonInfo, setDaemonInfo] = useState<DaemonInfo>(supervisor.getInfo());

  // Hardware defaults
  const maxCpuCores = Math.max(1, os.cpus()?.length || 4);
  const maxRamMb = Math.round((os.totalmem?.() || 8 * 1024 * 1024 * 1024) / (1024 * 1024));

  const [cpuCores, setCpuCoresState] = useState<number>(Math.min(4, maxCpuCores));
  const [ramLimitMb, setRamLimitMbState] = useState<number>(Math.min(4096, maxRamMb));
  const [gpuEnabled, setGpuEnabled] = useState<boolean>(false);
  const [cacheMaxMb, setCacheMaxMb] = useState<number>(2048);
  const [runtimes, setRuntimes] = useState({
    python: true,
    wasmtime: true,
    container: false,
  });

  const [activeRoomConfig, setActiveRoomConfig] = useState<{
    coordinator: string;
    roomId: string;
    token: string;
  }>(() => {
    if (!(process.env.VITEST || process.env.NODE_ENV === "test")) {
      try {
        const cfgPath = path.join(getSharedotsHome(), "worker-config.json");
        if (existsSync(cfgPath)) {
          const cfg = JSON.parse(readFileSync(cfgPath, "utf8")) as {
            coordinator?: string;
            roomId?: string;
            token?: string;
          };
          if (cfg.coordinator && cfg.roomId && cfg.token) {
            return {
              coordinator: cfg.coordinator,
              roomId: cfg.roomId,
              token: cfg.token,
            };
          }
        }
      } catch {
        // fallback below
      }
    }
    return {
      coordinator: "https://sharedots.onrender.com",
      roomId: "default-room",
      token: "default-token",
    };
  });

  useEffect(() => {
    const unsubLog = supervisor.onLog((line, level) => {
      addLog({ source: "daemon", level, message: line });
    });
    const unsubStatus = supervisor.onStatusChange((info) => {
      setDaemonInfo(info);
    });
    return () => {
      unsubLog();
      unsubStatus();
    };
  }, [supervisor, addLog]);

  const setCpuCores = useCallback(
    (action: number | ((prev: number) => number)) => {
      setCpuCoresState((prev) => {
        const next = typeof action === "function" ? action(prev) : action;
        return Math.max(1, Math.min(next, maxCpuCores));
      });
    },
    [maxCpuCores],
  );

  const setRamLimitMb = useCallback(
    (action: number | ((prev: number) => number)) => {
      setRamLimitMbState((prev) => {
        const next = typeof action === "function" ? action(prev) : action;
        return Math.max(512, Math.min(next, maxRamMb));
      });
    },
    [maxRamMb],
  );

  const toggleGpu = useCallback(() => {
    setGpuEnabled((g) => !g);
  }, []);

  const toggleRuntime = useCallback((key: "python" | "wasmtime" | "container") => {
    setRuntimes((r) => ({ ...r, [key]: !r[key] }));
  }, []);

  const startDaemon = useCallback(
    async (cfg: { coordinator: string; roomId: string; token: string }) => {
      setActiveRoomConfig(cfg);
      const cpuLimitPercent = Math.round((cpuCores / maxCpuCores) * 100);
      const launchOpts: DaemonLaunchOptions = {
        coordinator: cfg.coordinator,
        roomId: cfg.roomId,
        token: cfg.token,
        cpuLimitPercent,
        memoryLimitMb: ramLimitMb,
        cacheMaxMb,
        gpu: gpuEnabled,
      };
      return supervisor.start(launchOpts);
    },
    [supervisor, cpuCores, maxCpuCores, ramLimitMb, cacheMaxMb, gpuEnabled],
  );

  const stopDaemon = useCallback(async () => {
    return supervisor.stop();
  }, [supervisor]);

  const restartDaemon = useCallback(
    async (cfg: { coordinator: string; roomId: string; token: string }) => {
      setActiveRoomConfig(cfg);
      const cpuLimitPercent = Math.round((cpuCores / maxCpuCores) * 100);
      const launchOpts: DaemonLaunchOptions = {
        coordinator: cfg.coordinator,
        roomId: cfg.roomId,
        token: cfg.token,
        cpuLimitPercent,
        memoryLimitMb: ramLimitMb,
        cacheMaxMb,
        gpu: gpuEnabled,
      };
      return supervisor.restart(launchOpts);
    },
    [supervisor, cpuCores, maxCpuCores, ramLimitMb, cacheMaxMb, gpuEnabled],
  );

  const detachDaemon = useCallback(() => {
    return supervisor.detach();
  }, [supervisor]);

  const serializedArgs = useMemo(() => {
    const cpuLimitPercent = Math.round((cpuCores / maxCpuCores) * 100);
    return buildDaemonArgs({
      coordinator: activeRoomConfig.coordinator,
      roomId: activeRoomConfig.roomId,
      token: activeRoomConfig.token,
      cpuLimitPercent,
      memoryLimitMb: ramLimitMb,
      cacheMaxMb,
      gpu: gpuEnabled,
    });
  }, [activeRoomConfig, cpuCores, maxCpuCores, ramLimitMb, cacheMaxMb, gpuEnabled]);

  const serializedArgsString = useMemo(() => {
    return `sharedots-daemon ${serializedArgs.join(" ")}`;
  }, [serializedArgs]);

  return (
    <DaemonContext.Provider
      value={{
        status: daemonInfo.status,
        pid: daemonInfo.pid,
        workerId: daemonInfo.workerId,
        startedAt: daemonInfo.startedAt,
        binaryPath: daemonInfo.binaryPath,
        lastError: daemonInfo.lastError,
        cpuCores,
        maxCpuCores,
        ramLimitMb,
        maxRamMb,
        gpuEnabled,
        runtimes,
        cacheMaxMb,
        startDaemon,
        stopDaemon,
        restartDaemon,
        detachDaemon,
        setCpuCores,
        setRamLimitMb,
        toggleGpu,
        toggleRuntime,
        setCacheMaxMb,
        serializedArgs,
        serializedArgsString,
      }}
    >
      {children}
    </DaemonContext.Provider>
  );
};

export function useDaemon(): DaemonContextType {
  const ctx = useContext(DaemonContext);
  if (!ctx) {
    throw new Error("useDaemon must be used within a DaemonProvider");
  }
  return ctx;
}
