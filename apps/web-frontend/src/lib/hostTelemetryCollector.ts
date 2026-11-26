import { execFile } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";
import type {
  GpuAdapterTelemetry,
  HostProcessInfo,
  NetworkTelemetry,
  SystemTelemetry,
} from "@sharedots/protocol";

const execFileAsync = promisify(execFile);

export interface HostTelemetrySnapshot {
  hostname: string;
  platform: string;
  collectedAt: number;
  systemTelemetry: SystemTelemetry;
}

interface NetByteSample {
  rxBytes: number;
  txBytes: number;
  ts: number;
}

let cachedSnapshot: HostTelemetrySnapshot | null = null;
let inflightPromise: Promise<HostTelemetrySnapshot> | null = null;
let lastNetSample: NetByteSample | null = null;

function classifyGpuKind(name: string): "integrated" | "dedicated" | "virtual" {
  const lower = name.toLowerCase();
  if (lower.includes("virtual") || lower.includes("basic display") || lower.includes("vmware")) {
    return "virtual";
  }
  if (
    lower.includes("nvidia") ||
    lower.includes("geforce") ||
    lower.includes("rtx") ||
    lower.includes("gtx") ||
    lower.includes("quadro") ||
    lower.includes("radeon rx") ||
    lower.includes("arc a")
  ) {
    return "dedicated";
  }
  return "integrated";
}

function parseLinkSpeedMbps(raw: string | number | undefined): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return undefined;
  const m = /([\d.]+)\s*(Gbps|Mbps|Kbps)/i.exec(raw);
  if (!m) return undefined;
  const val = Number(m[1]);
  const unit = m[2]!.toLowerCase();
  if (unit === "gbps") return Math.round(val * 1000);
  if (unit === "kbps") return Math.round((val / 1000) * 10) / 10;
  return Math.round(val * 10) / 10;
}

function normalizeProcessRole(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("python")) return "python-runtime";
  if (lower.includes("sharedots") || lower.includes("node")) return "mesh-daemon";
  if (lower.includes("docker") || lower.includes("wsl") || lower.includes("vmmem")) return "container";
  if (lower.includes("chrome") || lower.includes("edge") || lower.includes("msedge")) return "browser";
  return "host-process";
}

const WIN_PROBE_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
$gpus = @(Get-CimInstance Win32_VideoController | Select-Object Name, AdapterRAM, DriverVersion)
$nv = $null
if (Get-Command nvidia-smi) {
  $nvRaw = nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu --format=csv,noheader,nounits
  if ($nvRaw) { $nv = @($nvRaw) }
}
$allCounters = (Get-Counter -Counter '\\Process(_Total)\\Thread Count','\\Process(_Total)\\Handle Count','\\LogicalDisk(_Total)\\% Disk Time','\\LogicalDisk(_Total)\\Disk Read Bytes/sec','\\LogicalDisk(_Total)\\Disk Write Bytes/sec','\\Memory\\Committed Bytes','\\Memory\\Commit Limit','\\GPU Adapter Memory(*)\\Shared Usage','\\GPU Engine(*)\\Utilization Percentage').CounterSamples
$gpuEngMax = 0
$sharedMaxBytes = 0
$byType = @{}
$counters = @()
foreach ($s in $allCounters) {
  $p = [string]$s.Path
  if ($p -match 'gpu engine' -and $s.InstanceName -match 'engtype_([^_]+)$') {
    $k = $Matches[1]
    $byType[$k] = [double]$byType[$k] + [double]$s.CookedValue
  } elseif ($p -match 'gpu adapter memory') {
    if ($s.CookedValue -gt $sharedMaxBytes) { $sharedMaxBytes = [double]$s.CookedValue }
  } else {
    $counters += [PSCustomObject]@{ Path = $p; CookedValue = [double]$s.CookedValue }
  }
}
foreach ($v in $byType.Values) { if ($v -gt $gpuEngMax) { $gpuEngMax = $v } }
$net = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' -and $_.Virtual -eq $false } | Sort-Object LinkSpeed -Descending | Select-Object -First 1 Name, InterfaceDescription, LinkSpeed, MediaType
$netStats = $null
if ($net) {
  $netStats = Get-NetAdapterStatistics -Name $net.Name | Select-Object Name, ReceivedBytes, SentBytes
}
$wlanText = netsh wlan show interfaces
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1 CurrentClockSpeed, MaxClockSpeed
$osInfo = Get-CimInstance Win32_OperatingSystem | Select-Object NumberOfProcesses
$procs = @(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 16 Id, ProcessName, @{Name='MemoryMb';Expression={[math]::Round($_.WorkingSet64 / 1MB)}})
[PSCustomObject]@{
  gpus = $gpus
  nvidia = $nv
  gpuEngPct = [math]::Min(100, [math]::Round($gpuEngMax, 1))
  gpuSharedMb = [math]::Round($sharedMaxBytes / 1MB)
  net = $net
  netStats = $netStats
  wlan = ($wlanText -join [Environment]::NewLine)
  cpu = $cpu
  osInfo = $osInfo
  counters = $counters
  procs = $procs
} | ConvertTo-Json -Depth 4 -Compress
`.trim();

const ENCODED_WIN_SCRIPT = Buffer.from(WIN_PROBE_SCRIPT, "utf16le").toString("base64");

function computeNetworkDelta(rxBytes?: number, txBytes?: number): { rxKbps?: number; txKbps?: number } {
  const now = Date.now();
  if (typeof rxBytes !== "number" || typeof txBytes !== "number") {
    return {};
  }
  if (!lastNetSample) {
    lastNetSample = { rxBytes, txBytes, ts: now };
    return { rxKbps: 0, txKbps: 0 };
  }
  const dtSec = Math.max(0.5, (now - lastNetSample.ts) / 1000);
  const dRx = Math.max(0, rxBytes - lastNetSample.rxBytes);
  const dTx = Math.max(0, txBytes - lastNetSample.txBytes);
  lastNetSample = { rxBytes, txBytes, ts: now };
  return {
    rxKbps: Math.round(((dRx * 8) / 1000 / dtSec) * 10) / 10,
    txKbps: Math.round(((dTx * 8) / 1000 / dtSec) * 10) / 10,
  };
}

async function collectWindowsTelemetry(): Promise<HostTelemetrySnapshot> {
  const hostname = os.hostname();
  const { stdout } = await execFileAsync(
    "powershell",
    ["-NoProfile", "-NonInteractive", "-EncodedCommand", ENCODED_WIN_SCRIPT],
    { timeout: 12000, maxBuffer: 2 * 1024 * 1024 },
  );

  const parsed = JSON.parse(stdout.trim() || "{}") as {
    gpus?: Array<{ Name?: string; AdapterRAM?: number; DriverVersion?: string }>;
    nvidia?: string[];
    gpuEngPct?: number;
    gpuSharedMb?: number;
    net?: { Name?: string; InterfaceDescription?: string; LinkSpeed?: string; MediaType?: string };
    netStats?: { Name?: string; ReceivedBytes?: number; SentBytes?: number };
    wlan?: string;
    cpu?: { CurrentClockSpeed?: number; MaxClockSpeed?: number };
    osInfo?: { NumberOfProcesses?: number };
    counters?: Array<{ Path?: string; CookedValue?: number }>;
    procs?: Array<{ Id?: number; ProcessName?: string; MemoryMb?: number; CpuSec?: number }>;
  };

  const nvRows = (parsed.nvidia || []).map((line) => {
    const [name, util, used, total, temp] = line.split(",").map((s) => s.trim());
    return {
      name: name || "NVIDIA GPU",
      utilizationPct: Number.isFinite(Number(util)) ? Number(util) : undefined,
      vramUsedMb: Number.isFinite(Number(used)) ? Number(used) : undefined,
      vramTotalMb: Number.isFinite(Number(total)) ? Number(total) : undefined,
      temperatureC: Number.isFinite(Number(temp)) ? Number(temp) : undefined,
    };
  });

  const gpuAdapters: GpuAdapterTelemetry[] = (parsed.gpus || [])
    .filter((g) => g.Name)
    .map((g) => {
      const name = g.Name!.trim();
      const kind = classifyGpuKind(name);
      const nvMatch =
        kind === "dedicated"
          ? nvRows.find(
              (n) =>
                name.toLowerCase().includes(n.name.toLowerCase()) ||
                n.name.toLowerCase().includes(name.toLowerCase()),
            ) ?? nvRows[0]
          : undefined;

      const adapterRamMb = g.AdapterRAM ? Math.round(Number(g.AdapterRAM) / (1024 * 1024)) : undefined;

      return {
        name,
        kind,
        utilizationPct:
          kind === "dedicated" && nvMatch?.utilizationPct !== undefined
            ? nvMatch.utilizationPct
            : kind === "integrated"
              ? parsed.gpuEngPct ?? 0
              : 0,
        vramUsedMb: nvMatch?.vramUsedMb ?? (kind === "dedicated" ? 0 : undefined),
        vramTotalMb: nvMatch?.vramTotalMb ?? (kind === "dedicated" ? adapterRamMb : undefined),
        sharedUsedMb: kind === "integrated" ? parsed.gpuSharedMb : undefined,
        temperatureC: nvMatch?.temperatureC,
        driverVersion: g.DriverVersion,
      };
    });

  gpuAdapters.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "integrated" ? -1 : 1));

  const wlanStr = parsed.wlan || "";
  const ssid = /^\s*SSID\s*:\s*(.+)$/im.exec(wlanStr)?.[1]?.trim();
  const radioType = /^\s*Radio type\s*:\s*(.+)$/im.exec(wlanStr)?.[1]?.trim();
  const signalRaw = /^\s*Signal\s*:\s*(\d+)%/im.exec(wlanStr)?.[1];
  const rxRateRaw = /^\s*Receive rate \(Mbps\)\s*:\s*([\d.]+)/im.exec(wlanStr)?.[1];
  const netDelta = computeNetworkDelta(parsed.netStats?.ReceivedBytes, parsed.netStats?.SentBytes);

  const isWifi =
    Boolean(ssid) ||
    (parsed.net?.Name || "").toLowerCase().includes("wi-fi") ||
    (parsed.net?.MediaType || "").toLowerCase().includes("802.11");

  const network: NetworkTelemetry = {
    adapterName: parsed.net?.InterfaceDescription || parsed.net?.Name,
    connectionType: isWifi ? "wifi" : parsed.net ? "ethernet" : "other",
    ssid,
    radioType,
    signalPct: signalRaw ? Number(signalRaw) : undefined,
    linkSpeedMbps:
      (rxRateRaw ? Number(rxRateRaw) : undefined) ?? parseLinkSpeedMbps(parsed.net?.LinkSpeed),
    rxKbps: netDelta.rxKbps,
    txKbps: netDelta.txKbps,
    totalRxBytes: parsed.netStats?.ReceivedBytes,
    totalTxBytes: parsed.netStats?.SentBytes,
  };

  const getCounter = (needle: string): number | undefined => {
    const found = (parsed.counters || []).find((c) => (c.Path || "").toLowerCase().includes(needle));
    return typeof found?.CookedValue === "number" && Number.isFinite(found.CookedValue)
      ? found.CookedValue
      : undefined;
  };

  const processes: HostProcessInfo[] = (parsed.procs || [])
    .filter((p) => p.Id !== undefined && p.ProcessName)
    .map((p) => ({
      pid: p.Id!,
      name: p.ProcessName!,
      memoryMb: p.MemoryMb ?? 0,
      role: normalizeProcessRole(p.ProcessName!),
    }));

  const diskPctRaw = getCounter("% disk time");
  const diskReadBytes = getCounter("disk read bytes/sec");
  const diskWriteBytes = getCounter("disk write bytes/sec");

  return {
    hostname,
    platform: os.platform(),
    collectedAt: Date.now(),
    systemTelemetry: {
      uptimeSec: Math.round(os.uptime()),
      processes,
      gpuAdapters,
      network,
      disk: {
        activePct:
          diskPctRaw !== undefined ? Math.min(100, Math.max(0, Math.round(diskPctRaw))) : undefined,
        readKbps: diskReadBytes !== undefined ? Math.round(diskReadBytes / 1024) : undefined,
        writeKbps: diskWriteBytes !== undefined ? Math.round(diskWriteBytes / 1024) : undefined,
      },
      taskManager: {
        cpuClockMhz: parsed.cpu?.CurrentClockSpeed ?? os.cpus()[0]?.speed,
        cpuMaxClockMhz: parsed.cpu?.MaxClockSpeed ?? os.cpus()[0]?.speed,
        processCount: parsed.osInfo?.NumberOfProcesses ?? processes.length,
        threadCount: getCounter("thread count") !== undefined ? Math.round(getCounter("thread count")!) : undefined,
        handleCount: getCounter("handle count") !== undefined ? Math.round(getCounter("handle count")!) : undefined,
        committedBytes: getCounter("committed bytes"),
        commitLimitBytes: getCounter("commit limit"),
      },
    },
  };
}

async function collectUnixTelemetry(): Promise<HostTelemetrySnapshot> {
  const cpus = os.cpus();
  let processes: HostProcessInfo[] = [];
  let rxBytes: number | undefined;
  let txBytes: number | undefined;
  let adapterName: string | undefined;

  try {
    const { stdout: psOut } = await execFileAsync("ps", ["-eo", "pid=,comm=,pcpu=,rss="], {
      timeout: 2000,
    });
    processes = psOut
      .split(/\r?\n/)
      .map((line) => {
        const m = line.trim().match(/^(\d+)\s+(\S+)\s+([\d.]+)\s+(\d+)/);
        if (!m) return null;
        return {
          pid: Number(m[1]),
          name: m[2]!,
          cpuPct: Number(m[3]),
          memoryMb: Math.round(Number(m[4]) / 1024),
          role: normalizeProcessRole(m[2]!),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => (b.memoryMb ?? 0) - (a.memoryMb ?? 0))
      .slice(0, 16);
  } catch {
    // ignore
  }

  try {
    if (process.platform === "linux") {
      const { readFileSync } = await import("node:fs");
      const dev = readFileSync("/proc/net/dev", "utf8");
      for (const line of dev.split(/\r?\n/).slice(2)) {
        const m = /^\s*([^:]+):\s*(\d+)(?:\s+\d+){7}\s+(\d+)/.exec(line);
        if (!m || m[1] === "lo") continue;
        const rx = Number(m[2]);
        const tx = Number(m[3]);
        if (rx + tx > (rxBytes ?? -1) + (txBytes ?? 0)) {
          adapterName = m[1]!.trim();
          rxBytes = rx;
          txBytes = tx;
        }
      }
    }
  } catch {
    // ignore
  }

  const netDelta = computeNetworkDelta(rxBytes, txBytes);
  return {
    hostname: os.hostname(),
    platform: os.platform(),
    collectedAt: Date.now(),
    systemTelemetry: {
      uptimeSec: Math.round(os.uptime()),
      loadAvg: os.loadavg().map((n) => Number(n.toFixed(2))),
      processes,
      network: {
        adapterName,
        connectionType: adapterName?.startsWith("wl") ? "wifi" : adapterName ? "ethernet" : "other",
        rxKbps: netDelta.rxKbps,
        txKbps: netDelta.txKbps,
        totalRxBytes: rxBytes,
        totalTxBytes: txBytes,
      },
      taskManager: {
        cpuClockMhz: cpus[0]?.speed,
        cpuMaxClockMhz: cpus[0]?.speed,
        processCount: processes.length,
      },
    },
  };
}

function triggerBackgroundRefresh(): Promise<HostTelemetrySnapshot> {
  if (inflightPromise) return inflightPromise;
  inflightPromise = (process.platform === "win32" ? collectWindowsTelemetry() : collectUnixTelemetry())
    .then((snap) => {
      cachedSnapshot = snap;
      return snap;
    })
    .catch(() =>
      cachedSnapshot || {
        hostname: os.hostname(),
        platform: os.platform(),
        collectedAt: Date.now(),
        systemTelemetry: { uptimeSec: Math.round(os.uptime()) },
      },
    )
    .finally(() => {
      inflightPromise = null;
    });
  return inflightPromise;
}

/**
 * Stale-while-revalidate host telemetry collector:
 * - Once populated, returns immediately (<5ms) while refreshing in the background every ~2.4s
 *   so navigating back from Home never stalls GPU / Wi-Fi / Task Manager charts for ~3 seconds.
 */
export async function getHostTelemetrySnapshot(): Promise<HostTelemetrySnapshot> {
  const now = Date.now();
  if (cachedSnapshot) {
    if (now - cachedSnapshot.collectedAt >= 2400) {
      void triggerBackgroundRefresh();
    }
    return cachedSnapshot;
  }

  return triggerBackgroundRefresh();
}
