import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";

export interface ProgressBarProps {
  percent: number;
  width?: number;
  label?: string;
  detail?: string;
  status?: "pending" | "running" | "completed" | "failed";
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  width = 24,
  label,
  detail,
  status = "running",
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = Math.round((clamped / 100) * width);
  const empty = width - filled;

  let fillChar = "=";
  let barColor = chalk.cyanBright;

  if (status === "completed" || clamped === 100) {
    barColor = chalk.greenBright;
  } else if (status === "failed") {
    barColor = chalk.redBright;
  } else if (status === "pending") {
    barColor = chalk.gray;
  }

  const fillStr = fillChar.repeat(filled);
  const emptyStr = " ".repeat(empty);

  return (
    <Box flexDirection="row">
      {label ? <Text>{chalk.white(label)} </Text> : null}
      <Text>
        [
        {barColor(fillStr)}
        {chalk.dim(emptyStr)}
        ]
      </Text>
      <Text> {chalk.bold(`${clamped}%`.padStart(4))}</Text>
      {detail ? <Text>{chalk.dim(` (${detail})`)}</Text> : null}
    </Box>
  );
};
