import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  detectTailscaleStatus,
  getLocalLanIPs,
  pingTailscalePeer,
  type CommandRunner,
  type LanInterface,
  type TailscaleStatus,
} from "../services/tailscale.js";

export interface TailscaleContextType {
  status: TailscaleStatus | null;
  isLoading: boolean;
  lanIPs: LanInterface[];
  peerLatencies: Record<string, { direct: boolean; latencyMs: number; relay?: string }>;
  refreshStatus: () => Promise<void>;
  pingPeer: (target: string) => Promise<{ direct: boolean; latencyMs: number; relay?: string }>;
  getPreferredMeshUrl: (port?: number) => string;
}

const TailscaleContext = createContext<TailscaleContextType | null>(null);

export const TailscaleProvider: React.FC<{
  children: React.ReactNode;
  runner?: CommandRunner;
  initialStatus?: TailscaleStatus;
}> = ({ children, runner, initialStatus }) => {
  const [status, setStatus] = useState<TailscaleStatus | null>(initialStatus || null);
  const [isLoading, setIsLoading] = useState(!initialStatus);
  const [lanIPs, setLanIPs] = useState<LanInterface[]>([]);
  const [peerLatencies, setPeerLatencies] = useState<
    Record<string, { direct: boolean; latencyMs: number; relay?: string }>
  >({});

  const refreshStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const s = await detectTailscaleStatus(runner);
      setStatus(s);
      setLanIPs(getLocalLanIPs());

      // If peers exist, populate initial latencies
      if (s.peers.length > 0) {
        const initialLats: Record<string, { direct: boolean; latencyMs: number; relay?: string }> = {};
        for (const p of s.peers) {
          initialLats[p.tailscaleIP] = {
            direct: p.direct,
            latencyMs: p.direct ? 12.0 : 42.0,
            relay: p.relay,
          };
        }
        setPeerLatencies((prev) => ({ ...initialLats, ...prev }));
      }
    } finally {
      setIsLoading(false);
    }
  }, [runner]);

  const pingPeer = useCallback(
    async (target: string) => {
      const result = await pingTailscalePeer(target, runner);
      setPeerLatencies((prev) => ({
        ...prev,
        [target]: { direct: result.direct, latencyMs: result.latencyMs, relay: result.relay },
      }));
      return result;
    },
    [runner],
  );

  const getPreferredMeshUrl = useCallback(
    (port = 4000) => {
      if (status?.running && status.primaryIp) {
        return `http://${status.primaryIp}:${port}`;
      }
      if (lanIPs.length > 0 && lanIPs[0]) {
        return `http://${lanIPs[0].address}:${port}`;
      }
      return `http://127.0.0.1:${port}`;
    },
    [status, lanIPs],
  );

  useEffect(() => {
    if (!initialStatus) {
      void refreshStatus();
    } else {
      setLanIPs(getLocalLanIPs());
    }
  }, [initialStatus, refreshStatus]);

  return (
    <TailscaleContext.Provider
      value={{
        status,
        isLoading,
        lanIPs,
        peerLatencies,
        refreshStatus,
        pingPeer,
        getPreferredMeshUrl,
      }}
    >
      {children}
    </TailscaleContext.Provider>
  );
};

export function useTailscale(): TailscaleContextType {
  const ctx = useContext(TailscaleContext);
  if (!ctx) {
    throw new Error("useTailscale must be used within a TailscaleProvider");
  }
  return ctx;
}
