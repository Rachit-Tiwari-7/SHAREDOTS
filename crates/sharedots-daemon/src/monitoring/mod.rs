use crate::hardware::discover_all_gpus;
use crate::protocol::{
    DiskTelemetry, GpuAdapterTelemetry, HostProcessInfo, HostServiceInfo, NetworkTelemetry,
    SystemTelemetry, TaskManagerDetails,
};
use std::process::Command;
use std::time::Instant;
use sysinfo::{Networks, ProcessesToUpdate, System};

#[derive(Debug, Clone)]
pub struct ResourceSnapshot {
    pub cpu_utilization: f64,
    pub memory_available: u64,
    pub memory_utilization: f64,
    pub gpu_utilizations: Vec<f64>,
    pub system_telemetry: SystemTelemetry,
}

pub struct ResourceMonitor {
    sys: System,
    networks: Networks,
    gpu_enabled: bool,
    last_net_sample: Option<(u64, u64, Instant)>,
    last_probe_at: Option<Instant>,
    cached_probe: Option<ProbeOverlay>,
    coordinator_url: String,
    work_dir: String,
}

#[derive(Debug, Clone, Default)]
struct ProbeOverlay {
    gpu_adapters: Vec<GpuAdapterTelemetry>,
    network: Option<NetworkTelemetry>,
    disk: Option<DiskTelemetry>,
    task_manager: Option<TaskManagerDetails>,
}

fn classify_gpu_kind(name: &str) -> &'static str {
    let lower = name.to_lowercase();
    if lower.contains("virtual")
        || lower.contains("basic display")
        || lower.contains("vmware")
        || lower.contains("parsec")
        || lower.contains("mirage")
    {
        return "virtual";
    }
    if lower.contains("nvidia")
        || lower.contains("geforce")
        || lower.contains("rtx")
        || lower.contains("gtx")
        || lower.contains("quadro")
        || lower.contains("tesla")
        || lower.contains("radeon rx")
        || lower.contains("radeon pro")
        || lower.contains("arc a")
    {
        return "dedicated";
    }
    "integrated"
}

fn normalize_process_role(name: &str) -> String {
    let lower = name.to_lowercase();
    if lower.contains("python") {
        "python-runtime".to_string()
    } else if lower.contains("sharedots") || lower.contains("node") {
        "mesh-daemon".to_string()
    } else if lower.contains("docker") || lower.contains("wsl") || lower.contains("vmmem") {
        "container".to_string()
    } else if lower.contains("chrome") || lower.contains("edge") || lower.contains("msedge") {
        "browser".to_string()
    } else {
        "host-process".to_string()
    }
}

#[derive(Debug, Clone)]
struct NvidiaCsvRow {
    name: String,
    util: Option<f64>,
    used_mb: Option<f64>,
    total_mb: Option<f64>,
    temp_c: Option<f64>,
}

fn parse_nvidia_csv_lines(lines: &[String]) -> Vec<NvidiaCsvRow> {
    lines
        .iter()
        .filter_map(|line| {
            let trimmed = line.trim();
            if trimmed.is_empty() {
                return None;
            }
            let parts: Vec<&str> = trimmed.split(',').map(|s| s.trim()).collect();
            let parse_num = |idx: usize| -> Option<f64> {
                let s = parts.get(idx)?.trim();
                if s.is_empty() || s.starts_with('[') {
                    return None;
                }
                s.parse::<f64>().ok().filter(|v| v.is_finite())
            };
            Some(NvidiaCsvRow {
                name: parts
                    .first()
                    .copied()
                    .filter(|s| !s.is_empty())
                    .unwrap_or("NVIDIA GPU")
                    .to_string(),
                util: parse_num(1),
                used_mb: parse_num(2),
                total_mb: parse_num(3),
                temp_c: parse_num(4),
            })
        })
        .collect()
}

fn probe_nvidia_adapters() -> Vec<GpuAdapterTelemetry> {
    let mut cmd = Command::new("nvidia-smi");
    cmd.args([
        "--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu",
        "--format=csv,noheader,nounits",
    ]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    let Ok(out) = cmd.output() else {
        return Vec::new();
    };
    if !out.status.success() {
        return Vec::new();
    }
    let lines: Vec<String> = String::from_utf8_lossy(&out.stdout)
        .lines()
        .map(|s| s.to_string())
        .collect();
    parse_nvidia_csv_lines(&lines)
        .into_iter()
        .map(|r| GpuAdapterTelemetry {
            name: r.name,
            kind: "dedicated".to_string(),
            utilization_pct: Some(r.util.unwrap_or(0.0).clamp(0.0, 100.0)),
            vram_used_mb: r.used_mb,
            vram_total_mb: r.total_mb,
            shared_used_mb: None,
            temperature_c: r.temp_c,
            driver_version: None,
        })
        .collect()
}

#[cfg(target_os = "windows")]
fn parse_regex_capture(haystack: &str, prefix: &str) -> Option<String> {
    for line in haystack.lines() {
        let trimmed = line.trim();
        if let Some(rest) = trimmed.strip_prefix(prefix) {
            let val = rest.trim().trim_start_matches(':').trim();
            if !val.is_empty() {
                return Some(val.to_string());
            }
        }
    }
    None
}

#[cfg(target_os = "windows")]
fn parse_link_speed_mbps(raw: Option<&str>) -> Option<f64> {
    let s = raw?.trim();
    let lower = s.to_lowercase();
    let num_part: String = lower
        .chars()
        .take_while(|c| c.is_ascii_digit() || *c == '.')
        .collect();
    let val = num_part.parse::<f64>().ok()?;
    if lower.contains("gbps") {
        Some((val * 1000.0).round())
    } else if lower.contains("kbps") {
        Some(((val / 1000.0) * 10.0).round() / 10.0)
    } else {
        Some((val * 10.0).round() / 10.0)
    }
}

#[cfg(target_os = "windows")]
fn probe_windows_overlay(
    rx_kbps: Option<f64>,
    tx_kbps: Option<f64>,
    total_rx_bytes: Option<u64>,
    total_tx_bytes: Option<u64>,
) -> Option<ProbeOverlay> {
    const SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
$gpus = @(Get-CimInstance Win32_VideoController | Select-Object Name, AdapterRAM, DriverVersion)
$nv = $null
if (Get-Command nvidia-smi) {
  $nvRaw = nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu --format=csv,noheader,nounits
  if ($nvRaw) { $nv = @($nvRaw) }
}
$allCounters = (Get-Counter -Counter '\Process(_Total)\Thread Count','\Process(_Total)\Handle Count','\LogicalDisk(_Total)\% Disk Time','\LogicalDisk(_Total)\Disk Read Bytes/sec','\LogicalDisk(_Total)\Disk Write Bytes/sec','\Memory\Committed Bytes','\Memory\Commit Limit','\GPU Adapter Memory(*)\Shared Usage','\GPU Engine(*)\Utilization Percentage').CounterSamples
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
$wlanText = netsh wlan show interfaces
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1 CurrentClockSpeed, MaxClockSpeed
$osInfo = Get-CimInstance Win32_OperatingSystem | Select-Object NumberOfProcesses
[PSCustomObject]@{
  gpus = $gpus
  nvidia = $nv
  gpuEngPct = [math]::Min(100, [math]::Round($gpuEngMax, 1))
  gpuSharedMb = [math]::Round($sharedMaxBytes / 1MB)
  net = $net
  wlan = ($wlanText -join [Environment]::NewLine)
  cpu = $cpu
  osInfo = $osInfo
  counters = $counters
} | ConvertTo-Json -Depth 4 -Compress
"#;

    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", SCRIPT]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    let out = cmd.output().ok()?;
    if !out.status.success() {
        return None;
    }

    let val: serde_json::Value = serde_json::from_slice(&out.stdout).ok()?;
    let nv_lines: Vec<String> = val
        .get("nvidia")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|x| x.as_str().map(|s| s.to_string()))
                .collect()
        })
        .unwrap_or_default();
    let nv_rows = parse_nvidia_csv_lines(&nv_lines);
    let gpu_eng_pct = val
        .get("gpuEngPct")
        .and_then(|v| v.as_f64())
        .map(|v| v.clamp(0.0, 100.0));
    let gpu_shared_mb = val.get("gpuSharedMb").and_then(|v| v.as_f64());

    let mut gpu_adapters: Vec<GpuAdapterTelemetry> = val
        .get("gpus")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|g| {
                    let name = g.get("Name")?.as_str()?.trim().to_string();
                    if name.is_empty() {
                        return None;
                    }
                    let kind = classify_gpu_kind(&name).to_string();
                    let nv_match = if kind == "dedicated" {
                        nv_rows
                            .iter()
                            .find(|n| {
                                let nl = name.to_lowercase();
                                let ml = n.name.to_lowercase();
                                nl.contains(&ml) || ml.contains(&nl)
                            })
                            .or_else(|| nv_rows.first())
                    } else {
                        None
                    };
                    let adapter_ram_mb = g
                        .get("AdapterRAM")
                        .and_then(|v| v.as_f64())
                        .map(|b| (b / (1024.0 * 1024.0)).round());
                    let driver_version = g
                        .get("DriverVersion")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string());

                    Some(GpuAdapterTelemetry {
                        name,
                        kind: kind.clone(),
                        utilization_pct: if kind == "dedicated" {
                            Some(nv_match.and_then(|n| n.util).unwrap_or(0.0).clamp(0.0, 100.0))
                        } else if kind == "integrated" {
                            Some(gpu_eng_pct.unwrap_or(0.0))
                        } else {
                            Some(0.0)
                        },
                        vram_used_mb: nv_match
                            .and_then(|n| n.used_mb)
                            .or(if kind == "dedicated" { Some(0.0) } else { None }),
                        vram_total_mb: nv_match
                            .and_then(|n| n.total_mb)
                            .or(if kind == "dedicated" { adapter_ram_mb } else { None }),
                        shared_used_mb: if kind == "integrated" {
                            gpu_shared_mb
                        } else {
                            None
                        },
                        temperature_c: nv_match.and_then(|n| n.temp_c),
                        driver_version,
                    })
                })
                .collect()
        })
        .unwrap_or_default();

    if gpu_adapters.is_empty() && !nv_rows.is_empty() {
        for nv in nv_rows {
            gpu_adapters.push(GpuAdapterTelemetry {
                kind: classify_gpu_kind(&nv.name).to_string(),
                name: nv.name,
                utilization_pct: Some(nv.util.unwrap_or(0.0).clamp(0.0, 100.0)),
                vram_used_mb: nv.used_mb,
                vram_total_mb: nv.total_mb,
                shared_used_mb: None,
                temperature_c: nv.temp_c,
                driver_version: None,
            });
        }
    }

    gpu_adapters.sort_by_key(|g| match g.kind.as_str() {
        "integrated" => 0,
        "dedicated" => 1,
        _ => 2,
    });

    let counters = val.get("counters").and_then(|v| v.as_array());
    let get_counter = |needle: &str| -> Option<f64> {
        counters?.iter().find_map(|c| {
            let p = c.get("Path")?.as_str()?.to_lowercase();
            if p.contains(needle) {
                c.get("CookedValue")?.as_f64().filter(|v| v.is_finite())
            } else {
                None
            }
        })
    };

    let wlan_str = val.get("wlan").and_then(|v| v.as_str()).unwrap_or("");
    let ssid = parse_regex_capture(wlan_str, "SSID");
    let radio_type = parse_regex_capture(wlan_str, "Radio type");
    let signal_pct = parse_regex_capture(wlan_str, "Signal")
        .and_then(|s| s.trim_end_matches('%').trim().parse::<f64>().ok());
    let rx_rate = parse_regex_capture(wlan_str, "Receive rate (Mbps)")
        .and_then(|s| s.parse::<f64>().ok());

    let net_obj = val.get("net");
    let net_name = net_obj.and_then(|n| n.get("Name")).and_then(|v| v.as_str());
    let net_desc = net_obj
        .and_then(|n| n.get("InterfaceDescription"))
        .and_then(|v| v.as_str());
    let net_media = net_obj.and_then(|n| n.get("MediaType")).and_then(|v| v.as_str());
    let net_speed = net_obj.and_then(|n| n.get("LinkSpeed")).and_then(|v| v.as_str());

    let is_wifi = ssid.is_some()
        || net_name
            .map(|s| s.to_lowercase().contains("wi-fi"))
            .unwrap_or(false)
        || net_media
            .map(|s| s.to_lowercase().contains("802.11"))
            .unwrap_or(false);

    let network = Some(NetworkTelemetry {
        adapter_name: net_desc.or(net_name).map(|s| s.to_string()),
        connection_type: Some(if is_wifi {
            "wifi".to_string()
        } else if net_obj.is_some() {
            "ethernet".to_string()
        } else {
            "other".to_string()
        }),
        ssid,
        radio_type,
        signal_pct,
        link_speed_mbps: rx_rate.or_else(|| parse_link_speed_mbps(net_speed)),
        rx_kbps,
        tx_kbps,
        total_rx_bytes,
        total_tx_bytes,
    });

    let disk = Some(DiskTelemetry {
        active_pct: get_counter("% disk time").map(|v| v.round().clamp(0.0, 100.0)),
        read_kbps: get_counter("disk read bytes/sec").map(|v| (v / 1024.0).round().max(0.0)),
        write_kbps: get_counter("disk write bytes/sec").map(|v| (v / 1024.0).round().max(0.0)),
    });

    let task_manager = Some(TaskManagerDetails {
        cpu_clock_mhz: val
            .get("cpu")
            .and_then(|c| c.get("CurrentClockSpeed"))
            .and_then(|v| v.as_f64()),
        cpu_max_clock_mhz: val
            .get("cpu")
            .and_then(|c| c.get("MaxClockSpeed"))
            .and_then(|v| v.as_f64()),
        process_count: val
            .get("osInfo")
            .and_then(|o| o.get("NumberOfProcesses"))
            .and_then(|v| v.as_u64()),
        thread_count: get_counter("thread count").map(|v| v.round().max(0.0) as u64),
        handle_count: get_counter("handle count").map(|v| v.round().max(0.0) as u64),
        committed_bytes: get_counter("committed bytes").map(|v| v.round().max(0.0) as u64),
        commit_limit_bytes: get_counter("commit limit").map(|v| v.round().max(0.0) as u64),
    });

    Some(ProbeOverlay {
        gpu_adapters,
        network,
        disk,
        task_manager,
    })
}

impl ResourceMonitor {
    pub fn new(gpu_enabled: bool) -> Self {
        Self::with_context(gpu_enabled, String::new(), String::new())
    }

    pub fn with_context(gpu_enabled: bool, coordinator_url: String, work_dir: String) -> Self {
        let mut sys = System::new_all();
        sys.refresh_cpu_usage();
        sys.refresh_memory();
        let networks = Networks::new_with_refreshed_list();
        Self {
            sys,
            networks,
            gpu_enabled,
            last_net_sample: None,
            last_probe_at: None,
            cached_probe: None,
            coordinator_url,
            work_dir,
        }
    }

    fn sample_network_totals(&mut self) -> (Option<String>, Option<u64>, Option<u64>, Option<f64>, Option<f64>) {
        self.networks.refresh();
        let mut best_name: Option<String> = None;
        let mut best_sum: u64 = 0;
        let mut total_rx: u64 = 0;
        let mut total_tx: u64 = 0;
        for (name, data) in self.networks.iter() {
            if name.to_lowercase().contains("loopback") || name == "lo" {
                continue;
            }
            let rx = data.total_received();
            let tx = data.total_transmitted();
            total_rx = total_rx.saturating_add(rx);
            total_tx = total_tx.saturating_add(tx);
            if rx + tx >= best_sum {
                best_sum = rx + tx;
                best_name = Some(name.clone());
            }
        }

        let now = Instant::now();
        let (rx_kbps, tx_kbps) = match self.last_net_sample {
            Some((prev_rx, prev_tx, prev_at)) => {
                let dt = now.duration_since(prev_at).as_secs_f64().max(0.5);
                let drx = total_rx.saturating_sub(prev_rx) as f64;
                let dtx = total_tx.saturating_sub(prev_tx) as f64;
                self.last_net_sample = Some((total_rx, total_tx, now));
                (
                    Some((((drx * 8.0) / 1000.0 / dt) * 10.0).round() / 10.0),
                    Some((((dtx * 8.0) / 1000.0 / dt) * 10.0).round() / 10.0),
                )
            }
            None => {
                self.last_net_sample = Some((total_rx, total_tx, now));
                (Some(0.0), Some(0.0))
            }
        };

        (best_name, Some(total_rx), Some(total_tx), rx_kbps, tx_kbps)
    }

    pub fn sample(&mut self) -> ResourceSnapshot {
        self.sample_with_tasks(0)
    }

    pub fn sample_with_tasks(&mut self, active_tasks: usize) -> ResourceSnapshot {
        self.sys.refresh_cpu_usage();
        self.sys.refresh_memory();
        self.sys.refresh_processes(ProcessesToUpdate::All, true);

        let cpu_util = (self.sys.global_cpu_usage() as f64).clamp(0.0, 100.0);
        let total = self.sys.total_memory().max(1);
        let avail = self.sys.available_memory().min(total);
        let mem_util = (((total - avail) as f64 / total as f64) * 100.0).clamp(0.0, 100.0);

        let (net_adapter_name, total_rx, total_tx, rx_kbps, tx_kbps) = self.sample_network_totals();

        let should_probe = self
            .last_probe_at
            .map(|t| t.elapsed().as_secs_f64() >= 3.0)
            .unwrap_or(true);

        if should_probe {
            #[cfg(target_os = "windows")]
            let overlay = probe_windows_overlay(rx_kbps, tx_kbps, total_rx, total_tx);
            #[cfg(not(target_os = "windows"))]
            let overlay = Some(ProbeOverlay {
                gpu_adapters: probe_nvidia_adapters(),
                network: Some(NetworkTelemetry {
                    adapter_name: net_adapter_name.clone(),
                    connection_type: Some(
                        net_adapter_name
                            .as_deref()
                            .map(|n| if n.starts_with("wl") { "wifi" } else { "ethernet" })
                            .unwrap_or("other")
                            .to_string(),
                    ),
                    rx_kbps,
                    tx_kbps,
                    total_rx_bytes: total_rx,
                    total_tx_bytes: total_tx,
                    ..Default::default()
                }),
                disk: None,
                task_manager: None,
            });
            if overlay.is_some() {
                self.cached_probe = overlay;
            }
            self.last_probe_at = Some(Instant::now());
        }

        let overlay = self.cached_probe.clone().unwrap_or_default();
        let gpu_adapters = if overlay.gpu_adapters.is_empty() {
            probe_nvidia_adapters()
        } else {
            overlay.gpu_adapters
        };

        let gpu_utilizations = if self.gpu_enabled {
            discover_all_gpus(total, avail)
                .into_iter()
                .map(|g| g.utilization.unwrap_or(0.0))
                .collect()
        } else {
            Vec::new()
        };

        let mut procs: Vec<HostProcessInfo> = self
            .sys
            .processes()
            .iter()
            .map(|(pid, proc_info)| {
                let name = proc_info.name().to_string_lossy().to_string();
                HostProcessInfo {
                    pid: pid.as_u32() as u64,
                    role: Some(normalize_process_role(&name)),
                    name,
                    cpu_pct: Some(((proc_info.cpu_usage() as f64) * 10.0).round() / 10.0),
                    memory_mb: Some((proc_info.memory() as f64 / (1024.0 * 1024.0)).round()),
                }
            })
            .collect();
        procs.sort_by(|a, b| {
            b.memory_mb
                .unwrap_or(0.0)
                .partial_cmp(&a.memory_mb.unwrap_or(0.0))
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        procs.truncate(12);

        let load = System::load_average();
        let cpu_clock = self.sys.cpus().first().map(|c| c.frequency() as f64);
        let fallback_tm = TaskManagerDetails {
            cpu_clock_mhz: cpu_clock,
            cpu_max_clock_mhz: cpu_clock,
            process_count: Some(self.sys.processes().len() as u64),
            committed_bytes: Some(self.sys.used_memory()),
            commit_limit_bytes: Some(total),
            ..Default::default()
        };

        let mut services = vec![HostServiceInfo {
            name: "sharedots-daemon".to_string(),
            status: "running".to_string(),
            detail: Some(format!("PID {} · {} active task(s)", std::process::id(), active_tasks)),
        }];
        if !self.coordinator_url.is_empty() {
            services.push(HostServiceInfo {
                name: "coordinator-ws-channel".to_string(),
                status: "running".to_string(),
                detail: Some(self.coordinator_url.clone()),
            });
        }
        if !self.work_dir.is_empty() {
            services.push(HostServiceInfo {
                name: "artifact-cas-cache".to_string(),
                status: "ready".to_string(),
                detail: Some(self.work_dir.clone()),
            });
        }

        let network = overlay.network.map(|mut n| {
            n.rx_kbps = rx_kbps.or(n.rx_kbps);
            n.tx_kbps = tx_kbps.or(n.tx_kbps);
            n.total_rx_bytes = total_rx.or(n.total_rx_bytes);
            n.total_tx_bytes = total_tx.or(n.total_tx_bytes);
            if n.adapter_name.is_none() {
                n.adapter_name = net_adapter_name.clone();
            }
            n
        });

        let system_telemetry = SystemTelemetry {
            uptime_sec: Some(System::uptime()),
            load_avg: Some(vec![
                (load.one * 100.0).round() / 100.0,
                (load.five * 100.0).round() / 100.0,
                (load.fifteen * 100.0).round() / 100.0,
            ]),
            processes: Some(procs),
            services: Some(services),
            gpu_adapters: if gpu_adapters.is_empty() {
                None
            } else {
                Some(gpu_adapters)
            },
            network,
            disk: overlay.disk,
            task_manager: overlay.task_manager.or(Some(fallback_tm)),
        };

        ResourceSnapshot {
            cpu_utilization: (cpu_util * 100.0).round() / 100.0,
            memory_available: avail,
            memory_utilization: (mem_util * 100.0).round() / 100.0,
            gpu_utilizations,
            system_telemetry,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_gpu_kinds_and_parses_nvidia_csv() {
        assert_eq!(classify_gpu_kind("Intel(R) Iris(R) Xe Graphics"), "integrated");
        assert_eq!(classify_gpu_kind("NVIDIA GeForce RTX 4060 Laptop GPU"), "dedicated");
        assert_eq!(classify_gpu_kind("Microsoft Basic Display Driver"), "virtual");

        let rows = parse_nvidia_csv_lines(&[
            "NVIDIA GeForce RTX 4060, 42, 1024, 8192, 61".to_string(),
            "NVIDIA GeForce RTX 3050, [N/A], 512, 4096, 55".to_string(),
        ]);
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0].name, "NVIDIA GeForce RTX 4060");
        assert_eq!(rows[0].util, Some(42.0));
        assert_eq!(rows[0].vram_total_mb_or(), Some(8192.0));
        assert_eq!(rows[1].util, None);
    }
}

#[cfg(test)]
trait NvidiaRowTestExt {
    fn vram_total_mb_or(&self) -> Option<f64>;
}

#[cfg(test)]
impl NvidiaRowTestExt for NvidiaCsvRow {
    fn vram_total_mb_or(&self) -> Option<f64> {
        self.total_mb
    }
}
