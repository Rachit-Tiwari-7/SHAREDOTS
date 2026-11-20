import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";

export interface GaugeProps {
  label?: string;
  percent: number;
  width?: number;
  valueText?: string;
  showPercent?: boolean;
}

export const Gauge: React.FC<GaugeProps> = ({
  label,
  percent,
  width = 16,
  valueText,
  showPercent = true,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = Math.round((clamped / 100) * width);
  const empty = width - filled;

  let barColor = chalk.cyanBright;
  if (clamped >= 85) {
    barColor = chalk.redBright;
  } else if (clamped >= 65) {
    barColor = chalk.yellowBright;
  }

  const fillStr = "=".repeat(filled);
  const emptyStr = " ".repeat(empty);

  return (
    <Box>
      {label ? <Text>{chalk.dim(`${label}: `)}</Text> : null}
      <Text>
        [
        {barColor(fillStr)}
        {chalk.dim(emptyStr)}
        ]
        {valueText ? ` ${valueText}` : ""}
        {showPercent ? chalk.cyan(` ${clamped}%`) : ""}
      </Text>
    </Box>
  );
};
