import chalk from "chalk";
import { Box, Text, useInput } from "ink";
import React, { useState } from "react";
import { ClusterWorker, useCluster } from "../../context/ClusterContext.js";
import { Badge } from "../common/Badge.js";
import { Gauge } from "../common/Gauge.js";

export const ClusterView: React.FC = () => {
  const { workers, overview, refreshWorkers } = useCluster();
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  // Arrow key navigation through workers
  useInput((input, key) => {
    if (key.upArrow) {
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (key.downArrow) {
      setSelectedIndex((prev) => Math.min(Math.max(0, workers.length - 1), prev + 1));
    } else if (input === "r" || input === "R") {
      void refreshWorkers();
    }
  });

  const selectedWorker: ClusterWorker | undefined = workers[selectedIndex];

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* 1. FLEET SUMMARY BAR */}
      <Box
        flexDirection="row"
        borderStyle="single"
        borderColor="cyan"
        paddingX={1}
        marginBottom={1}
      >
        <Text>
          <Text bold color="white">FLEET TOPOLOGY: </Text>
          <Text color="cyanBright">{overview.totalNodes} Nodes</Text>
          <Text color="gray"> ({overview.onlineNodes} Online)</Text>
          <Text>{chalk.dim(" │ ")}</Text>
          <Text bold color="white">CPU: </Text>
          <Text color="greenBright">{overview.totalCpuCores} Cores</Text>
          <Text>{chalk.dim(" │ ")}</Text>
          <Text bold color="white">RAM: </Text>
          <Text color="yellowBright">{overview.totalRamGb} GB</Text>
          <Text>{chalk.dim(" │ ")}</Text>
          <Text bold color="white">GPUs: </Text>
          <Text color="magentaBright">{overview.activeGpus} Active</Text>
        </Text>
      </Box>

      {/* 2. WORKER CARDS GRID / LIST & INSPECTION DRAWER */}
      {workers.length === 0 ? (
        <Box
          flexDirection="column"
          borderStyle="single"
          borderColor="gray"
          padding={2}
          alignItems="center"
        >
          <Text color="yellow">No compute workers registered in this room yet.</Text>
          <Text color="gray">
            Start the local daemon in Tab 2 or connect remote machines via Tab 1 Mesh Onboarding.
          </Text>
        </Box>
      ) : (
        <Box flexDirection="row" justifyContent="space-between">
          {/* Worker Cards Column (60% width) */}
          <Box flexDirection="column" width="58%">
            <Box marginBottom={1} justifyContent="space-between">
              <Text bold color="white">
                Cluster Nodes ({workers.length}):
              </Text>
              <Text color="gray">Use [↑/↓] to inspect</Text>
            </Box>

            {workers.map((worker, idx) => {
              const isSelected = idx === selectedIndex;
              const isOffline = worker.status === "OFFLINE";
              const borderColor = isSelected
                ? "cyanBright"
                : isOffline
                  ? "redBright"
                  : "gray";

              const ramTotalGb = (worker.memoryTotalBytes / (1024 * 1024 * 1024)).toFixed(1);
              const ramUsedGb = (
                (worker.memoryTotalBytes - worker.memoryAvailableBytes) /
                (1024 * 1024 * 1024)
              ).toFixed(1);

              return (
                <Box
                  key={worker.workerId}
                  flexDirection="column"
                  borderStyle={isSelected ? "double" : "single"}
                  borderColor={borderColor}
                  paddingX={1}
                  marginBottom={1}
                >
                  <Box justifyContent="space-between">
                    <Box>
                      {worker.status === "OFFLINE" ? (
                        <Badge
                          label={`OFFLINE (${worker.offlineCountdown ?? 15}s)`}
                          variant="offline"
                        />
                      ) : worker.status === "BUSY" ? (
                        <Badge label="BUSY" variant="busy" />
                      ) : (
                        <Badge label="ONLINE" variant="online" />
                      )}
                      <Text bold color="white">
                        {" "}
                        {worker.hostname}{" "}
                      </Text>
                      <Text color="gray">({worker.tailscaleIp || worker.ip})</Text>
                    </Box>
                    <Box>
                      <Text color="gray">
                        {worker.isDirect ? chalk.green("DIRECT") : chalk.yellow("RELAY")}{" "}
                        {worker.latencyMs}ms
                      </Text>
                    </Box>
                  </Box>

                  <Box flexDirection="row" justifyContent="space-between" marginTop={0}>
                    <Box width="48%">
                      <Gauge
                        label="CPU"
                        percent={worker.cpuUtilization || 15}
                        width={12}
                        valueText={`${worker.cpuCores} Cores`}
                      />
                    </Box>
                    <Box width="48%">
                      <Gauge
                        label="RAM"
                        percent={worker.memoryUtilization || 40}
                        width={12}
                        valueText={`${ramUsedGb}/${ramTotalGb}GB`}
                      />
                    </Box>
                  </Box>

                  <Box marginTop={0} justifyContent="space-between">
                    <Text color="gray">
                      OS: {worker.os} {worker.arch} │ Runtimes:{" "}
                      {worker.runtimes.length > 0 ? worker.runtimes.join(", ") : "python, wasm"}
                    </Text>
                    {worker.activeTaskId && (
                      <Text color="yellow">Task #{worker.activeTaskId.slice(0, 8)}</Text>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Box>

          {/* Node Inspection Drawer Column (40% width) */}
          {selectedWorker ? (
            <Box
              flexDirection="column"
              borderStyle="single"
              borderColor="cyan"
              paddingX={1}
              width="40%"
            >
              <Box justifyContent="center" marginBottom={1}>
                <Text bold color="cyanBright">
                  NODE TELEMETRY & INSPECTION
                </Text>
              </Box>

              <Text bold color="white">
                Worker ID:
              </Text>
              <Text color="gray">{selectedWorker.workerId}</Text>

              <Box marginTop={1} flexDirection="column">
                <Text>
                  {chalk.dim("Hostname:    ")} {chalk.whiteBright(selectedWorker.hostname)}
                </Text>
                <Text>
                  {chalk.dim("IP Address:  ")} {chalk.cyan(selectedWorker.tailscaleIp || selectedWorker.ip)}
                </Text>
                <Text>
                  {chalk.dim("Mesh Path:   ")}{" "}
                  {selectedWorker.isDirect
                    ? chalk.greenBright("Direct WireGuard (P2P)")
                    : chalk.yellowBright(`Relay (${selectedWorker.relay || "DERP"})`)}
                </Text>
                <Text>
                  {chalk.dim("Round-Trip:  ")} {chalk.greenBright(`${selectedWorker.latencyMs} ms`)}
                </Text>
              </Box>

              <Box marginTop={1} flexDirection="column">
                <Text bold color="white">
                  Hardware Specifications:
                </Text>
                <Text>
                  {chalk.dim("CPU Cores:   ")} {selectedWorker.cpuCores} Cores
                </Text>
                <Text>
                  {chalk.dim("Total RAM:   ")}{" "}
                  {(selectedWorker.memoryTotalBytes / (1024 * 1024 * 1024)).toFixed(2)} GB
                </Text>
                <Text>
                  {chalk.dim("Accelerators:")}{" "}
                  {selectedWorker.gpus.length > 0
                    ? selectedWorker.gpus.map((g) => g.model).join(", ")
                    : "None (CPU Only)"}
                </Text>
              </Box>

              <Box marginTop={1} flexDirection="column">
                <Text bold color="white">
                  Runtime Backends:
                </Text>
                <Text color="cyan">
                  {selectedWorker.runtimes.length > 0
                    ? selectedWorker.runtimes.map((r) => `[✔ ${r}]`).join(" ")
                    : "[✔ python3] [✔ wasmtime-wasi]"}
                </Text>
              </Box>

              <Box marginTop={1} flexDirection="column">
                <Text bold color="white">
                  Status & Reservation:
                </Text>
                <Text>
                  Current State:{" "}
                  {selectedWorker.status === "OFFLINE"
                    ? chalk.redBright("OFFLINE")
                    : selectedWorker.status === "BUSY"
                      ? chalk.yellowBright("BUSY (Executing Task)")
                      : chalk.greenBright("IDLE (Ready for dispatch)")}
                </Text>
                {selectedWorker.activeTaskId && (
                  <Text color="yellow">Active Task: {selectedWorker.activeTaskId}</Text>
                )}
              </Box>
            </Box>
          ) : null}
        </Box>
      )}
    </Box>
  );
};
