import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";

export interface HelpOverlayProps {
  onClose: () => void;
}

export const HelpOverlay: React.FC<HelpOverlayProps> = ({ onClose: _onClose }) => {
  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor="cyanBright"
      padding={1}
      width="100%"
    >
      <Box justifyContent="center" marginBottom={1}>
        <Text bold color="cyanBright">
          SHAREDOTS TUI — KEYBOARD NAVIGATION & SHORTCUTS
        </Text>
      </Box>

      <Box flexDirection="row" justifyContent="space-between">
        {/* Column 1: Global & Tab switching */}
        <Box flexDirection="column" width="48%">
          <Text bold color="white">
            GLOBAL SHORTCUTS
          </Text>
          <Text>{chalk.cyan("  1..5 / F1..F5  ")} Switch View (Mesh / Daemon / Fleet / Jobs / Logs)</Text>
          <Text>{chalk.cyan("  Tab / S-Tab    ")} Cycle tabs forward / backward</Text>
          <Text>{chalk.cyan("  w              ")} Open Web Dashboard bridge in browser</Text>
          <Text>{chalk.cyan("  r              ")} Force instant refresh of network and cluster</Text>
          <Text>{chalk.cyan("  ?              ")} Toggle this Help overlay</Text>
          <Text>{chalk.cyan("  q / Ctrl+C     ")} Open Graceful Shutdown dialog</Text>

          <Box marginTop={1} flexDirection="column">
            <Text bold color="white">
              TAB 1: MESH ONBOARDING
            </Text>
            <Text>{chalk.cyan("  h              ")} Host new room (binds Coordinator URL & QR)</Text>
            <Text>{chalk.cyan("  j              ")} Switch to Join Room form</Text>
            <Text>{chalk.cyan("  w              ")} Open Web Dashboard (/dashboard) in browser</Text>
          </Box>
        </Box>

        {/* Column 2: Daemon, Jobs, Logs */}
        <Box flexDirection="column" width="48%">
          <Text bold color="white">
            TAB 2: DAEMON SUPERVISOR & TUNER
          </Text>
          <Text>{chalk.cyan("  s / x / R      ")} Start / Stop / Restart daemon binary</Text>
          <Text>{chalk.cyan("  d              ")} Detach daemon to background</Text>
          <Text>{chalk.cyan("  + / - or ← / → ")} Adjust dedicated CPU cores</Text>
          <Text>{chalk.cyan("  [ / ]          ")} Adjust RAM ceiling in 512MB steps</Text>
          <Text>{chalk.cyan("  g              ")} Toggle CUDA / ROCm / Metal GPU</Text>
          <Text>{chalk.cyan("  p / w / c      ")} Toggle Python / WASM / Container</Text>

          <Box marginTop={1} flexDirection="column">
            <Text bold color="white">
              TAB 4 & 5: JOBS & LOGS
            </Text>
            <Text>{chalk.cyan("  1..4 (in Jobs) ")} Select compute preset</Text>
            <Text>{chalk.cyan("  Enter          ")} Dispatch job across cluster</Text>
            <Text>{chalk.cyan("  a / c / d / t  ")} Filter log stream (All / Coord / Daemon / Tasks)</Text>
            <Text>{chalk.cyan("  l              ")} Cycle log level (ALL / INFO / WARN / ERROR)</Text>
            <Text>{chalk.cyan("  /              ")} Focus log search query</Text>
            <Text>{chalk.cyan("  Space          ")} Pause / Resume auto-scrolling</Text>
          </Box>
        </Box>
      </Box>

      <Box marginTop={1} justifyContent="center">
        <Text color="gray">
          Press {chalk.cyanBright("[Esc]")} or {chalk.cyanBright("[?]")} to return to dashboard
        </Text>
      </Box>
    </Box>
  );
};
