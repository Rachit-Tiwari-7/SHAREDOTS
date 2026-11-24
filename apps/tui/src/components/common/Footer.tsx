import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";
import { useCluster } from "../../context/ClusterContext.js";
import { useDaemon } from "../../context/DaemonContext.js";

export interface FooterProps {
  columns?: number;
}

export const Footer: React.FC<FooterProps> = () => {
  const { status: daemonStatus, pid } = useDaemon();
  const { overview, activeJobs } = useCluster();

  let daemonTicker = chalk.dim("Daemon: STOPPED");
  if (daemonStatus === "RUNNING") {
    daemonTicker = chalk.greenBright(`Daemon: RUNNING (PID ${pid ?? "?"})`);
  } else if (daemonStatus === "DETACHED") {
    daemonTicker = chalk.gray(`Daemon: DETACHED (PID ${pid ?? "?"})`);
  } else if (daemonStatus === "SPAWNING") {
    daemonTicker = chalk.yellowBright("Daemon: SPAWNING");
  }

  const nodesTicker = overview.onlineNodes > 0
    ? chalk.cyan(`${overview.onlineNodes} node${overview.onlineNodes > 1 ? "s" : ""} online`)
    : chalk.gray("0 nodes");

  const runningJobs = activeJobs.filter((j) => j.status === "running").length;
  const jobsTicker = runningJobs > 0
    ? chalk.yellowBright(`${runningJobs} job active`)
    : chalk.dim("idle");

  return (
    <Box
      flexDirection="row"
      justifyContent="space-between"
      borderStyle="single"
      borderColor="gray"
      paddingX={1}
      flexShrink={0}
      width="100%"
      flexWrap="nowrap"
    >
      <Box flexGrow={1} flexShrink={1}>
        <Text color="gray" wrap="truncate-end">
          {chalk.cyan("[1-5]")} View {chalk.dim("│")} {chalk.cyan("[w]")} Web {chalk.dim("│")}{" "}
          {chalk.cyan("[?]")} Help {chalk.dim("│")} {chalk.cyan("[r]")} Refresh {chalk.dim("│")}{" "}
          {chalk.cyan("[q]")} Exit
        </Text>
      </Box>
      <Box flexShrink={0} marginLeft={1}>
        <Text wrap="truncate-end">
          {daemonTicker} {chalk.dim("│")} {nodesTicker} {chalk.dim("│")} {jobsTicker}
        </Text>
      </Box>
    </Box>
  );
};
