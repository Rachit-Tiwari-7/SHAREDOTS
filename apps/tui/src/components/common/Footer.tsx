import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";
import { useCluster } from "../../context/ClusterContext.js";
import { useDaemon } from "../../context/DaemonContext.js";

export interface FooterProps {
  columns?: number;
}

export const Footer: React.FC<FooterProps> = ({ columns = 80 }) => {
  const { status: daemonStatus, pid } = useDaemon();
  const { overview, activeJobs } = useCluster();

  const isNarrow = columns < 85;

  let daemonTicker = isNarrow ? chalk.dim("Daemon: OFF") : chalk.dim("Daemon: STOPPED");
  if (daemonStatus === "RUNNING") {
    daemonTicker = chalk.greenBright(isNarrow ? `Daemon: ON(${pid ?? "?"})` : `Daemon: RUNNING (PID ${pid ?? "?"})`);
  } else if (daemonStatus === "DETACHED") {
    daemonTicker = chalk.gray(isNarrow ? `Daemon: BG(${pid ?? "?"})` : `Daemon: DETACHED (PID ${pid ?? "?"})`);
  } else if (daemonStatus === "SPAWNING") {
    daemonTicker = chalk.yellowBright("Daemon: SPAWNING");
  }

  const nodesTicker = overview.onlineNodes > 0
    ? chalk.cyan(isNarrow ? `${overview.onlineNodes}N online` : `${overview.onlineNodes} node${overview.onlineNodes > 1 ? "s" : ""} online`)
    : chalk.gray(isNarrow ? "0N" : "0 nodes");

  const runningJobs = activeJobs.filter((j) => j.status === "running").length;
  const jobsTicker = runningJobs > 0
    ? chalk.yellowBright(isNarrow ? `${runningJobs}J active` : `${runningJobs} job active`)
    : chalk.dim("idle");

  return (
    <Box
      flexDirection="row"
      justifyContent="space-between"
      borderStyle="single"
      borderColor="gray"
      paddingX={1}
      flexShrink={0}
    >
      <Box>
        <Text color="gray">
          {chalk.cyan("[1-5]")} View {chalk.dim("│")} {chalk.cyan("[w]")} Web {chalk.dim("│")}{" "}
          {chalk.cyan("[?]")} Help {!isNarrow && <>{chalk.dim("│")} {chalk.cyan("[r]")} Refresh </>}
          {chalk.dim("│")} {chalk.cyan("[q]")} Exit
        </Text>
      </Box>
      <Box>
        <Text>
          {daemonTicker} {chalk.dim("│")} {nodesTicker} {chalk.dim("│")} {jobsTicker}
        </Text>
      </Box>
    </Box>
  );
};
