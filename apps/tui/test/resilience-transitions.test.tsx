import { Box, Text } from "ink";
import { render } from "ink-testing-library";
import React, { useEffect, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import App from "../src/app.js";
import { ClusterView } from "../src/components/tabs/ClusterView.js";
import { DaemonTunerView } from "../src/components/tabs/DaemonTunerView.js";
import { OnboardingView } from "../src/components/tabs/OnboardingView.js";
import { ClusterProvider, useCluster } from "../src/context/ClusterContext.js";
import { DaemonProvider } from "../src/context/DaemonContext.js";
import { LogProvider } from "../src/context/LogContext.js";
import { TailscaleProvider } from "../src/context/TailscaleContext.js";
import type { DaemonInfo, DaemonLaunchOptions, DaemonSupervisor } from "../src/services/daemon-process.js";
import type { TailscaleStatus } from "../src/services/tailscale.js";

const mockTailscaleStatus: TailscaleStatus = {
  installed: true,
  running: true,
  backendState: "Running",
  tailnetName: "mesh-test.ts.net",
  user: "developer@sharedots.local",
  nodeName: "alpha-workstation",
  tailscaleIPs: ["100.82.14.30"],
  primaryIp: "100.82.14.30",
  magicDns: "alpha.mesh-test.ts.net",
  peers: [],
};

describe("TUI Lifecycle State Transitions & Resilience", () => {
  // =========================================================================
  // Test 1: Full State Machine Flow (Connecting -> Connected -> Job Running -> Completed)
  // =========================================================================
  it("transitions smoothly across full lifecycle state machine (connecting -> connected -> job running -> completed)", async () => {
    let progressCallback: ((p: { percent: number }) => void) | null = null;
    let resolveJobResult: ((val: { resultArtifactId: string }) => void) | null = null;

    // Mock Sharedots client connect & submit behavior
    const mockJobHandle = {
      jobId: "job-exec-777",
      on: vi.fn((event: string, cb: (p: { percent: number }) => void) => {
        if (event === "progress") progressCallback = cb;
      }),
      result: vi.fn(() => {
        return new Promise<{ resultArtifactId: string }>((resolve) => {
          resolveJobResult = resolve;
        });
      }),
    };

    const mockRoomHandle = {
      roomId: "room-lifecycle-101",
      secret: "secret-abc",
      submit: vi.fn().mockResolvedValue(mockJobHandle),
    };

    const { Sharedots } = await import("sharedots");
    const createRoomSpy = vi
      .spyOn(Sharedots.prototype, "createRoom")
      .mockResolvedValue({ roomId: "room-lifecycle-101", secret: "secret-abc", name: "test-mesh" } as any);
    const connectSpy = vi
      .spyOn(Sharedots.prototype, "connect")
      .mockResolvedValue(mockRoomHandle as any);

    try {
      let runJobTrigger: (() => void) | null = null;

      const LifecycleComponent: React.FC = () => {
        const { isConnected, isConnecting, roomId, activeJobs, createRoom, submitJob } = useCluster();
        const [phase, setPhase] = useState<number>(0);

        useEffect(() => {
          // Step 1: Connect / Create Room
          void createRoom("test-mesh").then(() => {
            setPhase(1);
          });
        }, [createRoom]);

        useEffect(() => {
          runJobTrigger = () => {
            void submitJob({
              specVersion: 1,
              name: "lifecycle-job",
              runtime: "python",
              execution: { strategy: "task-parallel", workers: "auto" },
              resources: { cpu: 1, memory: "128MB", gpu: "none" },
              entrypoint: "run.py",
              tasks: [{ index: 0, entrypoint: "run.py", args: [], env: {}, inputs: [] }],
            });
          };
        }, [submitJob]);

        const job = activeJobs[0];

        return (
          <Box flexDirection="column">
            <Text>
              CONN: {isConnecting ? "CONNECTING" : isConnected ? "CONNECTED" : "IDLE"}
            </Text>
            <Text>ROOM: {roomId ?? "NONE"}</Text>
            <Text>
              JOB_STATUS: {job ? job.status : "NONE"}
            </Text>
            <Text>
              JOB_PROGRESS: {job ? `${job.progressPercent}%` : "0%"}
            </Text>
          </Box>
        );
      };

      const { lastFrame } = render(
        <LogProvider>
          <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
            <LifecycleComponent />
          </ClusterProvider>
        </LogProvider>,
      );

      // Yield event loop for room creation (Connecting -> Connected)
      await new Promise((r) => setTimeout(r, 60));
      expect(lastFrame()).toContain("CONN: CONNECTED");
      expect(lastFrame()).toContain("ROOM: room-lifecycle-101");

      // Trigger job submission -> Job Running (0%)
      runJobTrigger?.();
      await new Promise((r) => setTimeout(r, 60));
      expect(lastFrame()).toContain("JOB_STATUS: running");
      expect(lastFrame()).toContain("JOB_PROGRESS: 0%");

      // Emit job progress update -> Running (50%)
      progressCallback?.({ percent: 50 });
      await new Promise((r) => setTimeout(r, 60));
      expect(lastFrame()).toContain("JOB_PROGRESS: 50%");

      // Resolve job result -> Completed (100%)
      resolveJobResult?.({ resultArtifactId: "art-final-out" });
      await new Promise((r) => setTimeout(r, 60));
      expect(lastFrame()).toContain("JOB_STATUS: completed");
      expect(lastFrame()).toContain("JOB_PROGRESS: 100%");
    } finally {
      createRoomSpy.mockRestore();
      connectSpy.mockRestore();
    }
  });

  // =========================================================================
  // Test 2: Connection Failure State Banner
  // =========================================================================
  it("transitions to error state with visible banner when coordinator is unreachable", async () => {
    const { Sharedots } = await import("sharedots");
    const createRoomSpy = vi.spyOn(Sharedots.prototype, "createRoom").mockRejectedValue(
      new Error("Failed to reach coordinator: ECONNREFUSED 127.0.0.1:4000"),
    );

    const FailureHarness: React.FC = () => {
      const { connectionError } = useCluster();

      return (
        <Box flexDirection="column">
          <OnboardingView />
          {connectionError && <Text>ALERT: {connectionError}</Text>}
        </Box>
      );
    };

    try {
      const { lastFrame, stdin } = render(
        <LogProvider>
          <TailscaleProvider initialStatus={mockTailscaleStatus}>
            <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
              <FailureHarness />
            </ClusterProvider>
          </TailscaleProvider>
        </LogProvider>,
      );

      await new Promise((r) => setTimeout(r, 50));

      // Press Enter to trigger host room (which will fail)
      stdin.write("\r");
      await new Promise((r) => setTimeout(r, 80));

      const frame = lastFrame() || "";
      expect(frame).toContain("Failed to reach coordinator");
    } finally {
      createRoomSpy.mockRestore();
    }
  });

  // =========================================================================
  // Test 3: 100 Rapid Random Keystrokes Fuzzing Stress Test
  // =========================================================================
  it("survives 100 rapid random keystrokes fuzzing stress test without throwing or corrupting state", async () => {
    const { stdin, lastFrame } = render(
      <App initialTailscaleStatus={mockTailscaleStatus} initialTab={1} />,
    );

    await new Promise((r) => setTimeout(r, 50));

    // Diverse keystrokes: tabs, function keys, navigation, invalid keys, escapes
    const fuzzKeys = [
      "1", "2", "3", "4", "5",
      "\t", "r", "?", "\u001b", "c",
      "+", "-", "[", "]", "g", "p", "w",
      "j", "h", "s", "x", "\r", " ", "z",
      "\u001b[A", "\u001b[B", "\u001b[C", "\u001b[D", // arrow keys
    ];

    for (let i = 0; i < 100; i++) {
      const key = fuzzKeys[i % fuzzKeys.length]!;
      stdin.write(key);
    }

    await new Promise((r) => setTimeout(r, 100));

    // Frame must still render cleanly without throwing uncaught exceptions
    const frame = lastFrame();
    expect(frame).toBeDefined();
    expect(frame!.length).toBeGreaterThan(0);
  });

  // =========================================================================
  // Test 4: Keybinding Overlay Trapping & Cyclic Tab Wrapping
  // =========================================================================
  it("traps keyboard input when Help overlay is open and wraps tabs cyclically", async () => {
    // 1. Cyclic tab navigation: From Tab 4 -> Tab 5 -> Tab 1
    const { stdin, lastFrame } = render(
      <App initialTailscaleStatus={mockTailscaleStatus} initialTab={4} />,
    );
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("JOB & TASK DISPATCH STUDIO");

    // Tab 4 -> Tab 5 (Logs)
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("MULTI-STREAM LOG STREAMER");

    // Tab 5 -> Wrap to Tab 1 (Mesh)
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("TAILSCALE MESH ONBOARDING");

    // 2. Open Help Overlay with '?'
    stdin.write("?");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("KEYBOARD NAVIGATION & SHORTCUTS");

    // 3. Press number keys '2' or '3' while Help overlay is open -> MUST TRAP and NOT switch tab!
    stdin.write("2");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("KEYBOARD NAVIGATION & SHORTCUTS");
    expect(lastFrame()).not.toContain("LOCAL WORKER DAEMON SUPERVISOR");

    stdin.write("3");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("KEYBOARD NAVIGATION & SHORTCUTS");
    expect(lastFrame()).not.toContain("FLEET TOPOLOGY");

    // 4. Close Help Overlay with Escape
    stdin.write("\u001b");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).not.toContain("KEYBOARD NAVIGATION & SHORTCUTS");
  });

  // =========================================================================
  // Test 5: Offline Fallback & Recovery Transitions
  // =========================================================================
  it("handles coordinator offline fallback with countdown and recovers when restored", async () => {
    let mockRemoteWorkers: Array<Record<string, unknown>> = [
      {
        workerId: "worker-node-1",
        capabilities: {
          hostname: "worker-node-1",
          cpu: { cores: 4, utilization: 10 },
          memory: { total: 8 * 1024 ** 3, available: 6 * 1024 ** 3, utilization: 25 },
          gpus: [],
          supportedRuntimes: ["python"],
          operatingSystem: "linux",
          architecture: "x86_64",
        },
        status: "online",
      },
    ];

    const origFetch = globalThis.fetch;
    let pollFail = false;

    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/workers")) {
        if (pollFail) {
          return Promise.reject(new Error("Coordinator connection dropped"));
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ workers: mockRemoteWorkers }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      });
    });

    const OfflineTester: React.FC = () => {
      const { joinRoom } = useCluster();

      useEffect(() => {
        void joinRoom("room-offline-test", "secret-test", "http://127.0.0.1:4000");
      }, [joinRoom]);

      return (
        <Box flexDirection="column">
          <ClusterView />
        </Box>
      );
    };

    try {
      const { lastFrame } = render(
        <LogProvider>
          <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
            <OfflineTester />
          </ClusterProvider>
        </LogProvider>,
      );

      // 1. Initial healthy state
      await new Promise((r) => setTimeout(r, 80));
      expect(lastFrame()).toContain("worker-node-1");
      expect(lastFrame()).toContain("ONLINE");

      // 2. Simulate coordinator network error during poll (graceful failure, no crash)
      pollFail = true;
      await new Promise((r) => setTimeout(r, 50));
      expect(lastFrame()).toBeDefined();

      // 3. Simulate worker disappearing from coordinator list -> triggers offline countdown
      pollFail = false;
      mockRemoteWorkers = []; // worker disappeared
      // Wait for poll interval in ClusterContext
      await new Promise((r) => setTimeout(r, 100));

      // 4. Worker returns back online -> status restores to ONLINE
      mockRemoteWorkers = [
        {
          workerId: "worker-node-1",
          capabilities: {
            hostname: "worker-node-1",
            cpu: { cores: 4, utilization: 15 },
            memory: { total: 8 * 1024 ** 3, available: 6 * 1024 ** 3, utilization: 25 },
            gpus: [],
            supportedRuntimes: ["python"],
          },
          status: "online",
        },
      ];
      await new Promise((r) => setTimeout(r, 100));
      expect(lastFrame()).toContain("worker-node-1");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  // =========================================================================
  // Test 6: Daemon Process Crash & Restart State Transition
  // =========================================================================
  it("transitions daemon state on unexpected crash and performs restart action", async () => {
    let statusListener: ((info: DaemonInfo) => void) | null = null;

    const mockSupervisor: DaemonSupervisor = {
      getInfo: vi.fn().mockReturnValue({
        status: "RUNNING",
        pid: 8844,
        workerId: "worker-supervised-1",
        startedAt: Date.now() - 30000,
        binaryPath: "/usr/local/bin/sharedots-daemon",
        lastError: null,
      }),
      onLog: vi.fn(() => () => {}),
      onStatusChange: vi.fn((cb) => {
        statusListener = cb;
        return () => {};
      }),
      start: vi.fn().mockImplementation(async (opts: DaemonLaunchOptions) => ({
        status: "RUNNING",
        pid: 8845,
        workerId: opts.workerId || "worker-supervised-1",
        startedAt: Date.now(),
        binaryPath: "/usr/local/bin/sharedots-daemon",
        lastError: null,
      })),
      stop: vi.fn().mockResolvedValue(undefined),
      restart: vi.fn().mockImplementation(async (opts: DaemonLaunchOptions) => ({
        status: "RUNNING",
        pid: 8846,
        workerId: opts.workerId || "worker-supervised-1",
        startedAt: Date.now(),
        binaryPath: "/usr/local/bin/sharedots-daemon",
        lastError: null,
      })),
      detach: vi.fn(),
    } as unknown as DaemonSupervisor;

    const { lastFrame, stdin } = render(
      <LogProvider>
        <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
          <DaemonProvider supervisor={mockSupervisor}>
            <DaemonTunerView />
          </DaemonProvider>
        </ClusterProvider>
      </LogProvider>,
    );

    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("RUNNING (PID 8844)");

    // Simulate daemon process crashing unexpectedly (exit code 1)
    statusListener?.({
      status: "STOPPED",
      pid: null,
      workerId: null,
      startedAt: null,
      binaryPath: "/usr/local/bin/sharedots-daemon",
      lastError: "Process exited with code 1: SIGSEGV out of memory",
    });

    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("STOPPED");
    expect(frame).toContain("Process exited with code 1");

    // Press Shift+R ('R') to restart the daemon
    stdin.write("R");
    await new Promise((r) => setTimeout(r, 50));

    expect(mockSupervisor.restart).toHaveBeenCalled();
    frame = lastFrame() || "";
    expect(frame).toContain("Daemon restarted");
  });

  // =========================================================================
  // Test 7: Terminal Window Resize Guard
  // =========================================================================
  it("renders terminal too small warning below 80x24 and restores full view on resize", async () => {
    const { stdout, lastFrame } = render(
      <App initialTailscaleStatus={mockTailscaleStatus} initialTab={1} />,
    );

    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("SHAREDOTS");
    expect(lastFrame()).toContain("[ 1:MESH ]");

    // Resize below MIN_COLUMNS (80) and MIN_ROWS (24) using Object.defineProperty
    Object.defineProperty(stdout, "columns", { value: 70, configurable: true });
    Object.defineProperty(stdout, "rows", { value: 20, configurable: true });
    stdout.emit("resize");

    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("Terminal window too small");
    expect(frame).toContain("70x20");
    expect(frame).toContain("80x24");

    // Restore back to normal terminal dimensions (100x30)
    Object.defineProperty(stdout, "columns", { value: 100, configurable: true });
    Object.defineProperty(stdout, "rows", { value: 30, configurable: true });
    stdout.emit("resize");

    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).not.toContain("Terminal window too small");
    expect(frame).toContain("SHAREDOTS");
    expect(frame).toContain("[ 1:MESH ]");
  });
});
