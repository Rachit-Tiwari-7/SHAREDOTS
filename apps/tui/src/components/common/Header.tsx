import os from "node:os";
import chalk from "chalk";
import { Box, Text } from "ink";
import React, { useEffect, useState } from "react";
import { useCluster } from "../../context/ClusterContext.js";
import { useTailscale } from "../../context/TailscaleContext.js";

export interface HeaderProps {
  activeTab: number;
  onSelectTab?: (tab: number) => void;
  columns?: number;
}

const TABS = [
  { id: 1, label: "1:MESH" },
  { id: 2, label: "2:DAEMON" },
  { id: 3, label: "3:FLEET" },
  { id: 4, label: "4:JOBS" },
  { id: 5, label: "5:LOGS" },
];

export const Header: React.FC<HeaderProps> = ({ activeTab }) => {
  const { roomId, roomToken, isConnected } = useCluster();
  const { status, lanIPs } = useTailscale();
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toTimeString().split(" ")[0] || "");
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const cpuCores = os.cpus()?.length || 4;
  const memGb = Math.round((os.totalmem() || 16 * 1024 ** 3) / (1024 ** 3));
  const activeIp = status?.primaryIp || (lanIPs.length > 0 && lanIPs[0] ? lanIPs[0].address : "127.0.0.1");

  // Format network badge & prominent connection pill
  let netBadge = chalk.gray(`● IDLE | ${cpuCores}C/${memGb}G`);
  if (isConnected) {
    netBadge = chalk.bgGreen.black(" ● ONLINE ") + chalk.greenBright(` (${activeIp}) | ${cpuCores}C/${memGb}G`);
  } else if (status?.running && status.primaryIp) {
    netBadge = chalk.magentaBright(`⚡ MESH (${status.primaryIp}) | ${cpuCores}C/${memGb}G`);
  } else if (lanIPs.length > 0 && lanIPs[0]) {
    netBadge = chalk.blueBright(`● LAN (${lanIPs[0].address}) | ${cpuCores}C/${memGb}G`);
  }

  const roomDisplay = isConnected && roomId
    ? chalk.greenBright(`ROOM: ${roomId}`) + (roomToken ? chalk.dim(` [${roomToken}]`) : "")
    : chalk.gray("ROOM: NONE");

  return (
    <Box flexDirection="column" borderStyle="single" borderColor="cyan" paddingX={1} marginBottom={0} flexShrink={0} width="100%">
      <Box justifyContent="space-between" width="100%" flexWrap="nowrap">
        <Box flexGrow={1} flexShrink={1}>
          <Text bold color="cyan">
            SHAREDOTS
          </Text>
          <Text color="gray"> v0.1.9 </Text>
          <Text>{chalk.dim("│ ")}</Text>
          <Text wrap="truncate-end">{roomDisplay}</Text>
          <Text>{chalk.dim(" │ ")}</Text>
          <Text wrap="truncate-end">{netBadge}</Text>
        </Box>
        <Box flexShrink={0} marginLeft={1}>
          <Text color="gray">{timeStr}</Text>
        </Box>
      </Box>

      <Box marginTop={0} justifyContent="flex-start" flexWrap="wrap" width="100%">
        {TABS.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <Box key={t.id} marginRight={2}>
              <Text
                bold={isActive}
                color={isActive ? "black" : "gray"}
                backgroundColor={isActive ? "cyan" : undefined}
              >
                {` [ ${t.label} ] `}
              </Text>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
