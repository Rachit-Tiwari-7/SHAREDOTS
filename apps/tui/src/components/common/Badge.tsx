import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";

export type BadgeVariant =
  | "online"
  | "busy"
  | "draining"
  | "offline"
  | "mesh"
  | "lan"
  | "direct"
  | "relay"
  | "idle"
  | "running"
  | "stopped"
  | "spawning"
  | "detached"
  | "completed"
  | "failed"
  | "info";

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  prefixDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = "info", prefixDot = true }) => {
  let colorFn = chalk.cyan;
  let dotChar = "●";

  switch (variant) {
    case "online":
    case "running":
    case "completed":
    case "direct":
      colorFn = chalk.greenBright;
      break;
    case "busy":
    case "spawning":
    case "draining":
    case "relay":
      colorFn = chalk.yellowBright;
      break;
    case "offline":
    case "stopped":
    case "failed":
      colorFn = chalk.redBright;
      break;
    case "mesh":
      colorFn = chalk.magentaBright;
      dotChar = "⚡";
      break;
    case "lan":
      colorFn = chalk.blueBright;
      break;
    case "idle":
    case "detached":
      colorFn = chalk.gray;
      break;
    case "info":
    default:
      colorFn = chalk.cyanBright;
      break;
  }

  return (
    <Box>
      <Text>
        {prefixDot ? `${colorFn(dotChar)} ` : ""}
        {colorFn(`[${label.toUpperCase()}]`)}
      </Text>
    </Box>
  );
};
