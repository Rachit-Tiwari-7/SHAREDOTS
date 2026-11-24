import chalk from "chalk";
import { Box, Text, useApp, useInput, useStdout } from "ink";
import React, { useEffect, useState } from "react";
import { Footer } from "./components/common/Footer.js";
import { Header } from "./components/common/Header.js";
import { ExitDialog } from "./components/overlays/ExitDialog.js";
import { HelpOverlay } from "./components/overlays/HelpOverlay.js";
import { ClusterView } from "./components/tabs/ClusterView.js";
import { DaemonTunerView } from "./components/tabs/DaemonTunerView.js";
import { JobStudioView } from "./components/tabs/JobStudioView.js";
import { LogStreamerView } from "./components/tabs/LogStreamerView.js";
import { OnboardingView } from "./components/tabs/OnboardingView.js";
import { ClusterProvider, useCluster } from "./context/ClusterContext.js";
import { DaemonProvider, useDaemon } from "./context/DaemonContext.js";
import { LogProvider, useLogs } from "./context/LogContext.js";
import { TailscaleProvider, useTailscale } from "./context/TailscaleContext.js";
import type { DaemonSupervisor } from "./services/daemon-process.js";
import { openDashboardFromTui } from "./services/dashboard-bridge.js";
import type { CommandRunner, TailscaleStatus } from "./services/tailscale.js";

const MIN_COLUMNS = 80;
const MIN_ROWS = 24;

export interface AppProps {
  initialTab?: number;
  tailscaleRunner?: CommandRunner;
  initialTailscaleStatus?: TailscaleStatus;
  daemonSupervisor?: DaemonSupervisor;
  initialCoordinator?: string;
  onExit?: () => void;
}

const AppContent: React.FC<{ initialTab?: number; onExit?: () => void }> = ({
  initialTab = 1,
  onExit: customExit,
}) => {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const { refreshStatus } = useTailscale();
  const { refreshWorkers, isInputFocused, roomId, roomToken, coordinatorUrl } = useCluster();
  const { stopDaemon, detachDaemon, status: daemonStatus, pid: daemonPid } = useDaemon();
  const { addLog } = useLogs();

  const [activeTab, setActiveTab] = useState<number>(initialTab);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [showExitDialog, setShowExitDialog] = useState<boolean>(false);

  // Terminal dimensions check
  const [dims, setDims] = useState<{ columns: number; rows: number }>({
    columns: stdout ? stdout.columns || 80 : 80,
    rows: stdout ? stdout.rows || 24 : 24,
  });

  useEffect(() => {
    if (!stdout) return;
    const handleResize = () => {
      try {
        // Clear screen buffer and home cursor to eliminate ghost artifacts on resize
        stdout.write("\x1b[2J\x1b[0;0H");
      } catch {
        // ignore
      }
      setDims({
        columns: stdout.columns || 80,
        rows: stdout.rows || 24,
      });
    };
    stdout.on("resize", handleResize);
    return () => {
      stdout.off("resize", handleResize);
    };
  }, [stdout]);

  const handleExit = async (stopWorker: boolean) => {
    try {
      if (stopWorker) {
        addLog({ source: "system", level: "INFO", message: "Stopping daemon prior to exit..." });
        await stopDaemon();
      } else {
        addLog({ source: "system", level: "INFO", message: "Detaching daemon in background..." });
        detachDaemon();
        if (daemonPid) {
          process.stdout.write(
            `\n\x1b[32m✔ Daemon running in background (PID ${daemonPid}). Run 'sharedots worker status' or 'sharedots tui' to re-attach.\x1b[0m\n\n`,
          );
        }
      }
    } catch {
      // ignore
    }

    if (customExit) {
      customExit();
    } else {
      exit();
    }
  };

  useInput((input, key) => {
    // Overlays take precedence
    if (showHelp) {
      if (key.escape || input === "?") {
        setShowHelp(false);
      }
      return;
    }

    if (showExitDialog) {
      if (key.escape || input === "c" || input === "C") {
        setShowExitDialog(false);
      } else if (input === "s" || input === "S") {
        void handleExit(true);
      } else if (input === "d" || input === "D") {
        void handleExit(false);
      } else if (input === "y" || input === "Y" || key.return) {
        // Detach (keep computing) is default when running
        void handleExit(daemonStatus !== "RUNNING");
      }
      return;
    }

    // Function keys F1-F5 or Alt+1-5
    const isF1 = input === "\u001bOP" || (key as Record<string, unknown>).f1;
    const isF2 = input === "\u001bOQ" || (key as Record<string, unknown>).f2;
    const isF3 = input === "\u001bOR" || (key as Record<string, unknown>).f3;
    const isF4 = input === "\u001bOS" || (key as Record<string, unknown>).f4;
    const isF5 = input === "\u001b[15~" || (key as Record<string, unknown>).f5;
    const isAlt1 = (key.meta || (key as Record<string, unknown>).alt) && input === "1";
    const isAlt2 = (key.meta || (key as Record<string, unknown>).alt) && input === "2";
    const isAlt3 = (key.meta || (key as Record<string, unknown>).alt) && input === "3";
    const isAlt4 = (key.meta || (key as Record<string, unknown>).alt) && input === "4";
    const isAlt5 = (key.meta || (key as Record<string, unknown>).alt) && input === "5";

    // Focus isolation: if an input field is active, do not hijack typing
    if (isInputFocused) {
      if (key.ctrl && input === "c") {
        setShowExitDialog(true);
        return;
      }
      if (isF1 || isAlt1) setActiveTab(1);
      else if (isF2 || isAlt2) setActiveTab(2);
      else if (isF3 || isAlt3) setActiveTab(3);
      else if (isF4 || isAlt4) setActiveTab(4);
      else if (isF5 || isAlt5) setActiveTab(5);
      return;
    }

    // Global Help toggle
    if (input === "?") {
      setShowHelp(true);
      return;
    }

    // Global Exit dialog
    if (input === "q" || (key.ctrl && input === "c")) {
      setShowExitDialog(true);
      return;
    }

    // Global instant refresh
    if (input === "r") {
      void refreshStatus();
      void refreshWorkers();
      addLog({ source: "system", level: "INFO", message: "Instant metrics and peer refresh triggered" });
      return;
    }

    // Global Web Dashboard launcher
    if (input === "w" || input === "W") {
      void openDashboardFromTui({
        coordinatorUrl: coordinatorUrl || "https://sharedots.onrender.com",
        roomId,
        roomToken,
      }).then((url) => {
        addLog({ source: "system", level: "INFO", message: `Web Dashboard opened in browser: ${url}` });
      });
      return;
    }

    // Tab hotkeys 1-5
    // When on Tab 4 (JobStudioView), keys 1..4 are reserved for preset selection inside the view!
    if (activeTab === 4 && (input === "1" || input === "2" || input === "3" || input === "4")) {
      return;
    }

    if (input === "1" || isF1 || isAlt1) {
      setActiveTab(1);
    } else if (input === "2" || isF2 || isAlt2) {
      setActiveTab(2);
    } else if (input === "3" || isF3 || isAlt3) {
      setActiveTab(3);
    } else if (input === "4" || isF4 || isAlt4) {
      setActiveTab(4);
    } else if (input === "5" || isF5 || isAlt5) {
      setActiveTab(5);
    } else if (key.tab && !key.shift) {
      setActiveTab((prev) => (prev < 5 ? prev + 1 : 1));
    } else if (key.tab && key.shift) {
      setActiveTab((prev) => (prev > 1 ? prev - 1 : 5));
    }
  });

  // Size guard
  if (dims.columns < MIN_COLUMNS || dims.rows < MIN_ROWS) {
    return (
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor="yellowBright"
        padding={1}
        alignItems="center"
        justifyContent="center"
      >
        <Text bold color="yellowBright">
          Terminal window too small
        </Text>
        <Text color="white">
          Current: {chalk.red(`${dims.columns}x${dims.rows}`)} │ Required:{" "}
          {chalk.green(`${MIN_COLUMNS}x${MIN_ROWS}`)}
        </Text>
        <Text color="gray">Please expand or resize your terminal window to proceed.</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" width="100%">
      <Header activeTab={activeTab} columns={dims.columns} />

      <Box marginY={0} flexDirection="column">
        {showHelp ? (
          <HelpOverlay onClose={() => setShowHelp(false)} />
        ) : showExitDialog ? (
          <ExitDialog
            onConfirmExit={(stop) => void handleExit(stop)}
            onCancel={() => setShowExitDialog(false)}
          />
        ) : (
          <>
            {activeTab === 1 && <OnboardingView columns={dims.columns} rows={dims.rows} />}
            {activeTab === 2 && <DaemonTunerView />}
            {activeTab === 3 && <ClusterView />}
            {activeTab === 4 && <JobStudioView />}
            {activeTab === 5 && <LogStreamerView />}
          </>
        )}
      </Box>

      <Footer columns={dims.columns} />
    </Box>
  );
};

export const App: React.FC<AppProps> = ({
  initialTab = 1,
  tailscaleRunner,
  initialTailscaleStatus,
  daemonSupervisor,
  initialCoordinator = process.env.SHAREDOTS_COORDINATOR || "https://sharedots.onrender.com",
  onExit,
}) => {
  return (
    <LogProvider>
      <TailscaleProvider runner={tailscaleRunner} initialStatus={initialTailscaleStatus}>
        <DaemonProvider supervisor={daemonSupervisor}>
          <ClusterProvider initialCoordinator={initialCoordinator}>
            <AppContent initialTab={initialTab} onExit={onExit} />
          </ClusterProvider>
        </DaemonProvider>
      </TailscaleProvider>
    </LogProvider>
  );
};

export default App;
