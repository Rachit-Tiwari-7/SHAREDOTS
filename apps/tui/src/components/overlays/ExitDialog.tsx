import chalk from "chalk";
import { Box, Text } from "ink";
import React from "react";
import { useDaemon } from "../../context/DaemonContext.js";

export interface ExitDialogProps {
  onConfirmExit: (stopDaemon: boolean) => void;
  onCancel: () => void;
}

export const ExitDialog: React.FC<ExitDialogProps> = ({ onConfirmExit: _onConfirmExit, onCancel: _onCancel }) => {
  const { status, pid } = useDaemon();
  const isRunning = status === "RUNNING";

  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor="yellowBright"
      padding={1}
      width="100%"
    >
      <Box justifyContent="center" marginBottom={1}>
        <Text bold color="yellowBright">
          GRACEFUL SHUTDOWN & DETACHMENT
        </Text>
      </Box>

      <Box flexDirection="column" alignItems="center" marginBottom={1}>
        <Text>Are you sure you want to exit Sharedots TUI?</Text>
        {isRunning ? (
          <Text color="gray">
            Local daemon is currently computing {chalk.greenBright(`(PID ${pid ?? "?"})`)}.
          </Text>
        ) : (
          <Text color="gray">No local daemon is running.</Text>
        )}
      </Box>

      <Box flexDirection="column" alignItems="center">
        {isRunning ? (
          <>
            <Box marginBottom={1}>
              <Text>
                {chalk.cyanBright.bold("[D]")} or {chalk.cyanBright.bold("[Enter]")}{" "}
                {chalk.bold.underline("Detach & Run in Background (Worker keeps computing)")}{" "}
                {chalk.bgGreen.black(" RECOMMENDED ")}
              </Text>
            </Box>
            <Box marginBottom={1}>
              <Text>
                {chalk.redBright("[S]")} {chalk.bold("Stop Worker & Exit")} (terminates compute daemon)
              </Text>
            </Box>
          </>
        ) : (
          <Box marginBottom={1}>
            <Text>
              {chalk.redBright("[Y]")} or {chalk.redBright("[Enter]")} {chalk.bold("Exit")}
            </Text>
          </Box>
        )}
        <Box>
          <Text color="gray">
            Press {chalk.white("[Esc]")} or {chalk.white("[C]")} to cancel and resume
          </Text>
        </Box>
        {isRunning && pid && (
          <Box marginTop={1}>
            <Text color="dim">
              Tip: Re-attach anytime with 'sharedots tui' or check logs with 'sharedots worker logs'.
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
};
