import chalk from "chalk";
import { Box, Text, useInput } from "ink";
import React, { useState } from "react";
import { useCluster } from "../../context/ClusterContext.js";
import { useDaemon } from "../../context/DaemonContext.js";
import { Badge } from "../common/Badge.js";
import { Gauge } from "../common/Gauge.js";

export const DaemonTunerView: React.FC = () => {
  const {
    status,
    pid,
    workerId,
    startedAt,
    lastError,
    cpuCores,
    maxCpuCores,
    ramLimitMb,
    maxRamMb,
    gpuEnabled,
    runtimes,
    startDaemon,
    stopDaemon,
    restartDaemon,
    detachDaemon,
    setCpuCores,
    setRamLimitMb,
    toggleGpu,
    toggleRuntime,
    serializedArgsString,
  } = useDaemon();

  const { roomId, roomToken, coordinatorUrl } = useCluster();
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const handleStart = async () => {
    try {
      setActionMessage("Starting daemon...");
      await startDaemon({
        coordinator: coordinatorUrl || "https://sharedots.onrender.com",
        roomId: roomId || "room-mesh-alpha",
        token: roomToken || "token-secret-alpha",
      });
      if (!roomId) {
        setActionMessage("Started in standalone mode. Note: Create or join a room on Tab 1 to join the mesh.");
      } else {
        setActionMessage("Daemon process launched successfully.");
      }
    } catch (err: unknown) {
      setActionMessage(`Start failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleStop = async () => {
    try {
      setActionMessage("Stopping daemon...");
      await stopDaemon();
      setActionMessage("Daemon stopped.");
    } catch (err: unknown) {
      setActionMessage(`Stop failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleRestart = async () => {
    try {
      setActionMessage("Restarting daemon...");
      await restartDaemon({
        coordinator: coordinatorUrl || "https://sharedots.onrender.com",
        roomId: roomId || "room-mesh-alpha",
        token: roomToken || "token-secret-alpha",
      });
      setActionMessage("Daemon restarted.");
    } catch (err: unknown) {
      setActionMessage(`Restart failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleDetach = () => {
    detachDaemon();
    setActionMessage("Daemon detached to background process.");
  };

  useInput((input, key) => {
    if (input === "s" || input === "S") {
      void handleStart();
    } else if (input === "x" || input === "X") {
      void handleStop();
    } else if (input === "R") {
      void handleRestart();
    } else if (input === "d" || input === "D") {
      handleDetach();
    } else if (key.leftArrow || input === "-") {
      setCpuCores((c) => Math.max(1, c - 1));
    } else if (key.rightArrow || input === "+") {
      setCpuCores((c) => Math.min(maxCpuCores, c + 1));
    } else if (input === "[") {
      setRamLimitMb((m) => Math.max(512, m - 512));
    } else if (input === "]") {
      setRamLimitMb((m) => Math.min(maxRamMb, m + 512));
    } else if (input === "g" || input === "G") {
      toggleGpu();
    } else if (input === "p" || input === "P") {
      toggleRuntime("python");
    } else if (input === "w" || input === "W") {
      toggleRuntime("wasmtime");
    } else if (input === "c" || input === "C") {
      toggleRuntime("container");
    }
  });

  const uptimeSec = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  const cpuPercent = Math.round((cpuCores / maxCpuCores) * 100);
  const ramPercent = Math.round((ramLimitMb / maxRamMb) * 100);

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* 1. DAEMON LIFECYCLE CONTROLS */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor={status === "RUNNING" ? "greenBright" : "yellow"}
        paddingX={1}
        marginBottom={1}
      >
        <Box justifyContent="space-between">
          <Text bold color="cyanBright">
            LOCAL WORKER DAEMON SUPERVISOR
          </Text>
          <Box>
            {status === "RUNNING" && <Badge label={`RUNNING (PID ${pid ?? "?"})`} variant="running" />}
            {status === "SPAWNING" && <Badge label="SPAWNING..." variant="spawning" />}
            {status === "DETACHED" && <Badge label={`DETACHED (PID ${pid ?? "?"})`} variant="detached" />}
            {status === "STOPPED" && <Badge label="STOPPED" variant="stopped" />}
          </Box>
        </Box>

        <Box flexDirection="row" justifyContent="space-between" marginTop={1}>
          <Box flexDirection="column" width="55%">
            <Text>
              {chalk.dim("Supervised PID: ")} {chalk.whiteBright(pid ? String(pid) : "None")}
            </Text>
            <Text>
              {chalk.dim("Worker ID:      ")} {chalk.cyan(workerId || "auto-generated on boot")}
            </Text>
            <Text>
              {chalk.dim("Uptime:         ")} {status === "RUNNING" ? chalk.greenBright(`${uptimeSec}s`) : chalk.gray("offline")}
            </Text>
            {lastError && (
              <Text color="red">
                {chalk.dim("Last Error:     ")} {lastError}
              </Text>
            )}
          </Box>

          <Box flexDirection="column" width="45%" borderStyle="single" borderColor="gray" paddingX={1}>
            <Text bold color="white">
              Lifecycle Actions:
            </Text>
            <Text>
              {chalk.greenBright("[S]")} Start   {chalk.dim("│")} {chalk.redBright("[X]")} Stop
            </Text>
            <Text>
              {chalk.yellowBright("[Shift+R]")} Restart {chalk.dim("│")} {chalk.cyanBright("[D]")} Detach
            </Text>
          </Box>
        </Box>

        {actionMessage && (
          <Box marginTop={1}>
            <Text color="yellow">{actionMessage}</Text>
          </Box>
        )}
      </Box>

      {/* 2. DYNAMIC HARDWARE RESOURCE TUNER */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor="cyan"
        paddingX={1}
        marginBottom={1}
      >
        <Text bold color="cyanBright">
          DYNAMIC HARDWARE RESOURCE GOVERNOR
        </Text>

        {/* CPU Stepper */}
        <Box flexDirection="column" marginTop={1}>
          <Box justifyContent="space-between">
            <Text bold color="white">
              Dedicated CPU Allocation: {chalk.cyan(`${cpuCores} / ${maxCpuCores} Cores`)}
            </Text>
            <Text color="gray">
              Controls: {chalk.cyan("[← / -]")} Decrease {chalk.dim("│")} {chalk.cyan("[→ / +]")} Increase
            </Text>
          </Box>
          <Box marginTop={0}>
            <Gauge
              percent={cpuPercent}
              width={30}
              valueText={`${cpuCores}/${maxCpuCores} Cores`}
            />
          </Box>
        </Box>

        {/* RAM Stepper */}
        <Box flexDirection="column" marginTop={1}>
          <Box justifyContent="space-between">
            <Text bold color="white">
              Memory Ceiling Allocation: {chalk.cyan(`${ramLimitMb} / ${maxRamMb} MB`)}
            </Text>
            <Text color="gray">
              Controls: {chalk.cyan("[ [ ]")} -512MB {chalk.dim("│")} {chalk.cyan("[ ] ]")} +512MB
            </Text>
          </Box>
          <Box marginTop={0}>
            <Gauge
              percent={ramPercent}
              width={30}
              valueText={`${(ramLimitMb / 1024).toFixed(1)} / ${(maxRamMb / 1024).toFixed(1)} GB`}
            />
          </Box>
        </Box>

        {/* Accelerators & Runtimes */}
        <Box flexDirection="row" justifyContent="space-between" marginTop={1}>
          {/* Accelerators */}
          <Box flexDirection="column" width="48%">
            <Text bold color="white">
              Hardware Acceleration:
            </Text>
            <Text>
              {chalk.cyan("[G]")} CUDA / ROCm GPU:{" "}
              {gpuEnabled ? chalk.greenBright("● ENABLED") : chalk.gray("○ DISABLED")}
            </Text>
          </Box>

          {/* Runtimes */}
          <Box flexDirection="column" width="48%">
            <Text bold color="white">
              Sandboxed Execution Runtimes:
            </Text>
            <Text>
              {chalk.cyan("[P]")} Python 3:{" "}
              {runtimes.python ? chalk.greenBright("ON") : chalk.gray("OFF")}{" "}
              {chalk.dim("│")} {chalk.cyan("[W]")} WASI:{" "}
              {runtimes.wasmtime ? chalk.greenBright("ON") : chalk.gray("OFF")}{" "}
              {chalk.dim("│")} {chalk.cyan("[C]")} Docker:{" "}
              {runtimes.container ? chalk.greenBright("ON") : chalk.gray("OFF")}
            </Text>
          </Box>
        </Box>
      </Box>

      {/* 3. DYNAMIC ARGUMENT SERIALIZATION PREVIEW */}
      <Box flexDirection="column" borderStyle="single" borderColor="gray" paddingX={1}>
        <Text bold color="white">
          Serialized Daemon Execution Command:
        </Text>
        <Box marginTop={0}>
          <Text color="green">{serializedArgsString}</Text>
        </Box>
      </Box>
    </Box>
  );
};
