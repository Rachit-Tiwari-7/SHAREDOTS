import { render } from "ink-testing-library";
import React, { useEffect } from "react";
import { describe, expect, it } from "vitest";
import { LogStreamerView } from "../src/components/tabs/LogStreamerView.js";
import { LogProvider, useLogs } from "../src/context/LogContext.js";

const MockLoggerComponent: React.FC = () => {
  const { addLog } = useLogs();
  useEffect(() => {
    addLog({ source: "coordinator", level: "INFO", message: "Coordinator initialized on port 4000" });
    addLog({ source: "daemon", level: "WARN", message: "Worker memory cache near threshold" });
    addLog({ source: "task", level: "ERROR", message: "Task shard 3 failed verification" });
  }, [addLog]);

  return <LogStreamerView />;
};

describe("LogStreamerView Component", () => {
  it("renders multi-stream log controls and colored entries", async () => {
    const { lastFrame } = render(
      <LogProvider>
        <MockLoggerComponent />
      </LogProvider>,
    );
    await new Promise((r) => setTimeout(r, 50));

    const frame = lastFrame() || "";
    expect(frame).toContain("MULTI-STREAM LOG STREAMER & CONSOLE");
    expect(frame).toContain("[A] ALL");
    expect(frame).toContain("[C] COORD");
    expect(frame).toContain("[D] DAEMON");
    expect(frame).toContain("[T] TASKS");
    expect(frame).toContain("Coordinator initialized on port 4000");
    expect(frame).toContain("Worker memory cache near threshold");
    expect(frame).toContain("Task shard 3 failed verification");
  });

  it("filters logs by source using keyboard shortcuts", async () => {
    const { lastFrame, stdin } = render(
      <LogProvider>
        <MockLoggerComponent />
      </LogProvider>,
    );
    await new Promise((r) => setTimeout(r, 50));

    // Filter coordinator only
    stdin.write("c");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("Coordinator initialized");
    expect(frame).not.toContain("Task shard 3 failed");

    // Filter task only
    stdin.write("t");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("Task shard 3 failed");
    expect(frame).not.toContain("Coordinator initialized");

    // Back to ALL
    stdin.write("a");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("Coordinator initialized");
  });

  it("toggles pause/streaming state using [Space]", async () => {
    const { lastFrame, stdin } = render(
      <LogProvider>
        <MockLoggerComponent />
      </LogProvider>,
    );
    await new Promise((r) => setTimeout(r, 50));

    expect(lastFrame()).toContain("[STREAMING]");

    stdin.write(" ");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("[PAUSED]");

    stdin.write(" ");
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("[STREAMING]");
  });
});
