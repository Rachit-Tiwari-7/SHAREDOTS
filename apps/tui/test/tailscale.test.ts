import { describe, expect, it } from "vitest";
import {
  detectTailscaleStatus,
  filterAndSortLanInterfaces,
  generateQrCode,
  getLocalLanIPs,
  pingTailscalePeer,
  type CommandRunner,
} from "../src/services/tailscale.js";

describe("Tailscale Service", () => {
  it("detects running Tailscale mesh status from JSON output", async () => {
    const mockJson = JSON.stringify({
      BackendState: "Running",
      MagicDNSSuffix: "acme-corp.ts.net",
      Self: {
        ID: "self-node-1",
        HostName: "dev-laptop",
        DNSName: "dev-laptop.acme-corp.ts.net.",
        TailscaleIPs: ["100.82.14.30", "fd7a:115c:a1e0::1e"],
        UserID: 101,
        OS: "linux",
        Online: true,
      },
      User: {
        "101": { LoginName: "alice@example.com", DisplayName: "Alice Dev" },
      },
      Peer: {
        "peer-node-2": {
          ID: "peer-node-2",
          HostName: "worker-charlie",
          DNSName: "worker-charlie.acme-corp.ts.net.",
          TailscaleIPs: ["100.94.12.5"],
          OS: "linux",
          Online: true,
          CurAddr: "192.168.1.15:41641",
          Relay: "",
          Active: true,
        },
        "peer-node-3": {
          ID: "peer-node-3",
          HostName: "worker-derp",
          DNSName: "worker-derp.acme-corp.ts.net.",
          TailscaleIPs: ["100.77.8.91"],
          OS: "darwin",
          Online: true,
          Relay: "nyc",
          Active: false,
        },
      },
    });

    const mockRunner: CommandRunner = async (_cmd, args) => {
      if (args[0] === "status") {
        return { stdout: mockJson, stderr: "", exitCode: 0 };
      }
      return { stdout: "", stderr: "", exitCode: 1 };
    };

    const status = await detectTailscaleStatus(mockRunner, "tailscale");
    expect(status.installed).toBe(true);
    expect(status.running).toBe(true);
    expect(status.backendState).toBe("Running");
    expect(status.tailnetName).toBe("acme-corp.ts.net");
    expect(status.user).toBe("alice@example.com");
    expect(status.nodeName).toBe("dev-laptop");
    expect(status.primaryIp).toBe("100.82.14.30");
    expect(status.peers).toHaveLength(2);

    const directPeer = status.peers.find((p) => p.hostname === "worker-charlie");
    expect(directPeer).toBeDefined();
    expect(directPeer?.direct).toBe(true);
    expect(directPeer?.tailscaleIP).toBe("100.94.12.5");

    const relayPeer = status.peers.find((p) => p.hostname === "worker-derp");
    expect(relayPeer).toBeDefined();
    expect(relayPeer?.direct).toBe(false);
    expect(relayPeer?.relay).toBe("nyc");
  });

  it("handles disconnected or needs-login Tailscale state", async () => {
    const mockJson = JSON.stringify({
      BackendState: "NeedsLogin",
      Self: {
        Online: false,
        TailscaleIPs: [],
      },
    });

    const mockRunner: CommandRunner = async () => ({
      stdout: mockJson,
      stderr: "",
      exitCode: 0,
    });

    const status = await detectTailscaleStatus(mockRunner, "tailscale");
    expect(status.installed).toBe(true);
    expect(status.running).toBe(false);
    expect(status.backendState).toBe("NeedsLogin");
  });

  it("handles missing Tailscale binary gracefully", async () => {
    const mockRunner: CommandRunner = async () => ({
      stdout: "",
      stderr: "tailscale: command not found",
      exitCode: 127,
    });

    const status = await detectTailscaleStatus(mockRunner, "tailscale");
    expect(status.installed).toBe(false);
    expect(status.running).toBe(false);
    expect(status.backendState).toBe("NotInstalled");
  });

  it("pings a peer and parses direct vs relay latency", async () => {
    const mockRunnerDirect: CommandRunner = async () => ({
      stdout: "pong from 100.94.12.5 (via 192.168.1.15:41641) in 14.8ms\n",
      stderr: "",
      exitCode: 0,
    });

    const resDirect = await pingTailscalePeer("100.94.12.5", mockRunnerDirect, "tailscale");
    expect(resDirect.direct).toBe(true);
    expect(resDirect.latencyMs).toBe(14.8);

    const mockRunnerRelay: CommandRunner = async () => ({
      stdout: "pong from 100.77.8.91 via DERP(fra) in 48.2ms\n",
      stderr: "",
      exitCode: 0,
    });

    const resRelay = await pingTailscalePeer("100.77.8.91", mockRunnerRelay, "tailscale");
    expect(resRelay.direct).toBe(false);
    expect(resRelay.relay).toBe("fra");
    expect(resRelay.latencyMs).toBe(48.2);
  });

  it("generates an ASCII QR code for mobile / remote worker onboarding", async () => {
    const qr = await generateQrCode("sharedots worker join room-123 --coordinator http://100.82.14.30:4000");
    expect(qr).toBeTruthy();
    expect(qr.length).toBeGreaterThan(50);
  });

  it("discovers local LAN interfaces for fallback mode", () => {
    const lans = getLocalLanIPs();
    expect(Array.isArray(lans)).toBe(true);
  });

  it("filters out link-local APIPA 169.254 addresses and prioritizes active physical adapters", () => {
    const mockInterfaces = {
      Tailscale: [
        {
          address: "169.254.83.107",
          netmask: "255.255.0.0",
          family: "IPv4" as const,
          mac: "00:00:00:00:00:00",
          internal: false,
          cidr: "169.254.83.107/16",
        },
      ],
      "Wi-Fi": [
        {
          address: "172.25.185.12",
          netmask: "255.255.240.0",
          family: "IPv4" as const,
          mac: "00:11:22:33:44:55",
          internal: false,
          cidr: "172.25.185.12/20",
        },
      ],
      "vEthernet (WSL)": [
        {
          address: "172.28.16.1",
          netmask: "255.255.240.0",
          family: "IPv4" as const,
          mac: "00:15:5d:00:00:01",
          internal: false,
          cidr: "172.28.16.1/20",
        },
      ],
      Loopback: [
        {
          address: "127.0.0.1",
          netmask: "255.0.0.0",
          family: "IPv4" as const,
          mac: "00:00:00:00:00:00",
          internal: true,
          cidr: "127.0.0.1/8",
        },
      ],
    };

    const result = filterAndSortLanInterfaces(mockInterfaces);
    expect(result).toHaveLength(2);
    // APIPA 169.254.83.107 should be filtered out
    expect(result.some((r) => r.address === "169.254.83.107")).toBe(false);
    // Wi-Fi should be first prioritized over virtual WSL adapter
    expect(result[0]?.name).toBe("Wi-Fi");
    expect(result[0]?.address).toBe("172.25.185.12");
    expect(result[1]?.name).toBe("vEthernet (WSL)");
  });
});
