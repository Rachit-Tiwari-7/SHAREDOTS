import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { CircuitLogo, CYCLE_LEN, renderFrameLines } from "../src/components/common/CircuitLogo.js";
import { Footer } from "../src/components/common/Footer.js";
import { Header } from "../src/components/common/Header.js";
import { OnboardingView } from "../src/components/tabs/OnboardingView.js";
import { ClusterProvider } from "../src/context/ClusterContext.js";
import { DaemonProvider } from "../src/context/DaemonContext.js";
import { LogProvider } from "../src/context/LogContext.js";

const stripAnsi = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "");

describe("CircuitLogo & Resize-Friendly TUI Layout", () => {
  it("renders 13 rows of 25 upper-half-block characters with exact RGB colors", () => {
    const lines = renderFrameLines(0);
    expect(lines).toHaveLength(13);
    for (const line of lines) {
      const plain = stripAnsi(line);
      expect(plain).toHaveLength(25);
      expect(plain).toBe("▀".repeat(25));
      expect(line.endsWith("\x1b[0m")).toBe(true);
    }
    // Background RGB [3, 73, 99] and white node RGB [255, 255, 255]
    expect(lines[0]).toContain("3;73;99");
    expect(lines.join("\n")).toContain("255;255;255");
    // Static track RGB [92, 137, 155]
    expect(lines.join("\n")).toContain("92;137;155");
  });

  it("animates frames over CYCLE_LEN without crashing and respects paused prop", async () => {
    vi.useFakeTimers();
    try {
      const { lastFrame, rerender } = render(<CircuitLogo intervalMs={65} />);
      const f0 = lastFrame();
      expect(f0).toBeTruthy();

      await vi.advanceTimersByTimeAsync(65 * 5);
      const f5 = lastFrame();
      expect(f5).not.toBe(f0);

      rerender(<CircuitLogo paused intervalMs={65} />);
      const fPaused = lastFrame();
      await vi.advanceTimersByTimeAsync(65 * 5);
      expect(lastFrame()).toBe(fPaused);
    } finally {
      vi.useRealTimers();
    }
    expect(CYCLE_LEN).toBe(48);
  });

  it("hides CircuitLogo gracefully in OnboardingView when terminal < 60x20 and shows it at >= 80x24", () => {
    const { lastFrame: smallFrame } = render(
      <LogProvider>
        <ClusterProvider initialCoordinator="https://sharedots.onrender.com">
          <OnboardingView columns={55} rows={18} />
        </ClusterProvider>
      </LogProvider>,
    );
    const smallOut = smallFrame() || "";
    expect(smallOut).not.toContain("▀".repeat(25));
    expect(smallOut).toContain("SHAREDOTS MESH");

    const { lastFrame: normalFrame } = render(
      <LogProvider>
        <ClusterProvider initialCoordinator="https://sharedots.onrender.com">
          <OnboardingView columns={80} rows={24} />
        </ClusterProvider>
      </LogProvider>,
    );
    const normalOut = normalFrame() || "";
    expect(normalOut).toContain("▀".repeat(25));
    expect(normalOut).toContain("COORDINATOR & CLUSTER NETWORK STATUS");
    expect(normalOut).toContain("CONNECTED CLUSTER NODES");
  });

  it("compacts Header when columns < 60", () => {
    const { lastFrame } = render(
      <LogProvider>
        <ClusterProvider initialCoordinator="https://sharedots.onrender.com">
          <Header activeTab={1} columns={50} />
        </ClusterProvider>
      </LogProvider>,
    );
    const frame = lastFrame() || "";
    expect(frame).toContain("SHAREDOTS");
    expect(frame).toContain("[1]");
    expect(frame).not.toContain("[ 1:MESH ]");
  });

  it("compacts Footer when columns < 60", () => {
    const { lastFrame } = render(
      <LogProvider>
        <DaemonProvider>
          <ClusterProvider initialCoordinator="https://sharedots.onrender.com">
            <Footer columns={50} />
          </ClusterProvider>
        </DaemonProvider>
      </LogProvider>,
    );
    const frame = lastFrame() || "";
    expect(frame).toContain("[1-5]");
    expect(frame).not.toContain("Refresh");
  });
});
