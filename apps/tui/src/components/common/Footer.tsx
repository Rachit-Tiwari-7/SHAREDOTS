import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";
import { useCluster } from "../../context/ClusterContext.js";
import { useDaemon } from "../../context/DaemonContext.js";

export const Footer: React.FC = () => {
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
    <Box flexDirection="row" justifyContent="space-between" borderStyle="single" borderColor="gray" paddingX={1}>
      <Box>
        <Text color="gray">
          {chalk.cyan("[1-5]")} View {chalk.dim("│")} {chalk.cyan("[Tab]")} Next {chalk.dim("│")}{" "}
          {chalk.cyan("[?]")} Help {chalk.dim("│")} {chalk.cyan("[r]")} Refresh {chalk.dim("│")}{" "}
          {chalk.cyan("[q]")} Exit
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
