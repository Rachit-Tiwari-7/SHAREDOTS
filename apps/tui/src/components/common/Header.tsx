import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import chalk from "chalk";
import { Box, Text, useStdout } from "ink";
import React, { useEffect, useMemo, useState } from "react";
import { useCluster } from "../../context/ClusterContext.js";
import { getLocalLanIPs } from "../../services/network.js";

function getTuiVersion(): string {
  try {
    let dir = dirname(fileURLToPath(import.meta.url));
    for (let i = 0; i < 4; i++) {
      const pkgPath = resolve(dir, "package.json");
      if (existsSync(pkgPath)) {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { name?: string; version?: string };
        if (pkg.version && (pkg.name === "@sharedots/cli" || pkg.name === "@sharedots/tui")) {
          return pkg.version;
        }
      }
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } catch {
    // fallback below
  }
  return process.env.npm_package_version || "0.1.14";
}

const TUI_VERSION = getTuiVersion();

export interface HeaderProps {
  activeTab: number;
  onSelectTab?: (tab: number) => void;
  columns?: number;
}

const TABS = [
  { id: 1, label: "1:MESH", short: "1" },
  { id: 2, label: "2:DAEMON", short: "2" },
  { id: 3, label: "3:FLEET", short: "3" },
  { id: 4, label: "4:JOBS", short: "4" },
  { id: 5, label: "5:LOGS", short: "5" },
];

export const Header: React.FC<HeaderProps> = ({ activeTab, columns }) => {
  const { stdout } = useStdout();
  const { roomId, roomToken, isConnected } = useCluster();
  const lanIPs = useMemo(() => getLocalLanIPs(), []);
  const [timeStr, setTimeStr] = useState<string>("");
  const [liveCols, setLiveCols] = useState<number>(stdout?.columns || 80);

  useEffect(() => {
    if (columns !== undefined || !stdout) return;
    const onResize = () => setLiveCols(stdout.columns || 80);
    stdout.on("resize", onResize);
    return () => {
      stdout.off("resize", onResize);
    };
  }, [columns, stdout]);

  const effectiveCols = columns ?? liveCols;
  const isCompact = effectiveCols < 60;

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const next = now.toTimeString().slice(0, 5);
      setTimeStr((prev) => (prev === next ? prev : next));
    };
    updateTime();
    const timer = setInterval(updateTime, 15_000);
    return () => clearInterval(timer);
  }, []);

  const cpuCores = os.cpus()?.length || 4;
  const memGb = Math.round((os.totalmem() || 16 * 1024 ** 3) / (1024 ** 3));
  const activeIp = (lanIPs.length > 0 && lanIPs[0] ? lanIPs[0].address : "127.0.0.1");

  // Format network badge & prominent connection pill
  let netBadge = chalk.gray(`● IDLE | ${cpuCores}C/${memGb}G`);
  if (isConnected) {
    netBadge = chalk.bgGreen.black(" ● ONLINE ") + chalk.greenBright(` (${activeIp}) | ${cpuCores}C/${memGb}G`);
  } else if (lanIPs.length > 0 && lanIPs[0]) {
    netBadge = chalk.blueBright(`● LAN (${lanIPs[0].address}) | ${cpuCores}C/${memGb}G`);
  }

  const shortToken = roomToken && roomToken.length > 10 ? `${roomToken.slice(0, 8)}…` : roomToken;
  const roomDisplay = isConnected && roomId
    ? chalk.greenBright(`ROOM: ${roomId}`) + (shortToken ? chalk.dim(` [${shortToken}]`) : "")
    : chalk.gray("ROOM: NONE");

  return (
    <Box flexDirection="column" borderStyle="single" borderColor="cyan" paddingX={1} marginBottom={0} flexShrink={0} width="100%" minWidth={0}>
      <Box justifyContent="space-between" width="100%" flexWrap="nowrap" minWidth={0}>
        <Box flexGrow={1} flexShrink={1} minWidth={0} flexWrap="nowrap">
          <Box flexShrink={0}>
            <Text bold color="cyanBright">
              ◈{" "}
            </Text>
            <Text bold color="cyan">
              SHAREDOTS
            </Text>
            {!isCompact && (
              <>
                <Text color="gray"> v{TUI_VERSION} </Text>
                <Text>{chalk.dim("│ ")}</Text>
              </>
            )}
            {isCompact && <Text> </Text>}
          </Box>
          <Box flexShrink={1} minWidth={0}>
            <Text wrap="truncate-end">{roomDisplay}</Text>
          </Box>
          {!isCompact && (
            <Box flexShrink={1} minWidth={0}>
              <Text>{chalk.dim(" │ ")}</Text>
              <Text wrap="truncate-end">{netBadge}</Text>
            </Box>
          )}
        </Box>
        {!isCompact && (
          <Box flexShrink={0} marginLeft={1}>
            <Text color="gray">{timeStr}</Text>
          </Box>
        )}
      </Box>

      <Box marginTop={0} justifyContent="flex-start" flexWrap="wrap" width="100%" minWidth={0}>
        {TABS.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <Box key={t.id} marginRight={isCompact ? 1 : 2}>
              <Text
                bold={isActive}
                color={isActive ? "black" : "gray"}
                backgroundColor={isActive ? "cyan" : undefined}
              >
                {isCompact ? ` [${t.short}] ` : ` [ ${t.label} ] `}
              </Text>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
