use crate::executor::container::{probe_container_runtime, ContainerRuntimeInfo};
use crate::protocol::{CpuInfo, GpuInfo, MemoryInfo, WorkerCapabilities, WorkerLimits};
use std::path::PathBuf;
use std::process::Command;
use sysinfo::System;
use tracing::{debug, info, warn};

#[derive(Debug, Clone)]
pub struct HardwareDiscovery {
    pub python_executable: Option<PathBuf>,
    pub python_version: Option<String>,
    pub numpy_version: Option<String>,
    pub container_runtime: Option<ContainerRuntimeInfo>,
}

/// Probe candidate Python interpreters and verify `import numpy` succeeds.
/// Pins the exact resolved `sys.executable` path so task execution is deterministic.
pub fn probe_python_with_numpy() -> (Option<PathBuf>, Option<String>, Option<String>) {
    let probe_script = "import sys, numpy; print(sys.executable); print(sys.version.split()[0]); print(numpy.__version__)";

    let mut candidates: Vec<(&str, Vec<&str>)> = Vec::new();
    if let Ok(explicit) = std::env::var("SHAREDOTS_PYTHON") {
        if !explicit.trim().is_empty() {
            let leaked: &'static str = Box::leak(explicit.into_boxed_str());
            candidates.push((leaked, vec!["-c", probe_script]));
        }
    }
    candidates.push(("python3", vec!["-c", probe_script]));
    candidates.push(("python", vec!["-c", probe_script]));
    #[cfg(windows)]
    candidates.push(("py", vec!["-3", "-c", probe_script]));

    for (bin, args) in candidates {
        let mut cmd = Command::new(bin);
        cmd.args(&args);
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000);
        }
        match cmd.output() {
            Ok(out) if out.status.success() => {
                let stdout = String::from_utf8_lossy(&out.stdout);
                let lines: Vec<&str> = stdout
                    .lines()
                    .map(|l| l.trim())
                    .filter(|l| !l.is_empty())
                    .collect();
                if lines.len() >= 3 {
                    let exe = PathBuf::from(lines[0]);
                    if exe.exists() {
                        info!(
                            executable = %exe.display(),
                            python_version = lines[1],
                            numpy_version = lines[2],
                            "Verified Python + NumPy runtime"
                        );
                        return (
                            Some(exe),
                            Some(lines[1].to_string()),
                            Some(lines[2].to_string()),
                        );
                    }
                }
            }
            Ok(out) => {
                debug!(
                    candidate = bin,
                    status = ?out.status.code(),
                    stderr = %String::from_utf8_lossy(&out.stderr).trim(),
                    "Python candidate probe did not satisfy numpy requirement"
                );
            }
            Err(err) => {
                debug!(candidate = bin, error = %err, "Python candidate not executable");
            }
        }
    }

    warn!("No working Python 3 + NumPy interpreter discovered; worker will NOT advertise 'python' runtime");
    (None, None, None)
}

/// Probe NVIDIA GPUs via `nvidia-smi`. Returns empty Vec if absent or unavailable.
pub fn probe_nvidia_gpus() -> Vec<GpuInfo> {
    let mut cmd = Command::new("nvidia-smi");
    cmd.args([
        "--query-gpu=name,memory.total,memory.free,utilization.gpu",
        "--format=csv,noheader,nounits",
    ]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    let output = cmd.output();

    let Ok(out) = output else {
        return Vec::new();
    };
    if !out.status.success() {
        return Vec::new();
    }

    let stdout = String::from_utf8_lossy(&out.stdout);
    let mut gpus = Vec::new();
    for line in stdout.lines() {
        let parts: Vec<&str> = line.split(',').map(|s| s.trim()).collect();
        if parts.len() < 4 {
            continue;
        }
        let model = parts[0].to_string();
        let mem_total_mib: u64 = parts[1].parse().unwrap_or(0);
        let mem_free_mib: u64 = parts[2].parse().unwrap_or(0);
        let util: Option<f64> = parts[3].parse().ok();

        gpus.push(GpuInfo {
            vendor: "NVIDIA".to_string(),
            model,
            memory_total: mem_total_mib * 1024 * 1024,
            memory_available: mem_free_mib * 1024 * 1024,
            utilization: util,
            supported_backends: vec!["cuda".to_string()],
        });
    }
    gpus
}

/// Probe AMD ROCm GPUs via `rocm-smi --showproductname --showmeminfo vram --json`.
pub fn probe_rocm_gpus() -> Vec<GpuInfo> {
    let output = Command::new("rocm-smi")
        .args(["--showproductname", "--showmeminfo", "vram", "--json"])
        .output();

    let Ok(out) = output else {
        return Vec::new();
    };
    if !out.status.success() {
        return Vec::new();
    }

    let Ok(json) = serde_json::from_slice::<serde_json::Value>(&out.stdout) else {
        return Vec::new();
    };
    let Some(obj) = json.as_object() else {
        return Vec::new();
    };

    let mut gpus = Vec::new();
    for (_card, info) in obj {
        let model = info
            .get("Card Series")
            .or_else(|| info.get("Card model"))
            .and_then(|v| v.as_str())
            .unwrap_or("AMD ROCm GPU")
            .to_string();
        let total = info
            .get("VRAM Total Memory (B)")
            .and_then(|v| v.as_str())
            .and_then(|s| s.parse::<u64>().ok())
            .unwrap_or(0);
        let used = info
            .get("VRAM Total Used Memory (B)")
            .and_then(|v| v.as_str())
            .and_then(|s| s.parse::<u64>().ok())
            .unwrap_or(0);
        if total > 0 {
            gpus.push(GpuInfo {
                vendor: "AMD".to_string(),
                model,
                memory_total: total,
                memory_available: total.saturating_sub(used),
                utilization: None,
                supported_backends: vec!["rocm".to_string()],
            });
        }
    }
    gpus
}

/// Probe Apple Silicon / Metal GPUs on macOS honestly via `system_profiler`.
#[cfg(target_os = "macos")]
pub fn probe_metal_gpus(total_system_mem: u64, avail_system_mem: u64) -> Vec<GpuInfo> {
    let output = Command::new("system_profiler")
        .args(["SPDisplaysDataType", "-json"])
        .output();
    let Ok(out) = output else {
        return Vec::new();
    };
    if !out.status.success() {
        return Vec::new();
    }
    let Ok(json) = serde_json::from_slice::<serde_json::Value>(&out.stdout) else {
        return Vec::new();
    };
    let Some(items) = json.get("SPDisplaysDataType").and_then(|v| v.as_array()) else {
        return Vec::new();
    };
    let mut gpus = Vec::new();
    for item in items {
        let metal = item
            .get("spdisplays_mtlgpufamilysupport")
            .or_else(|| item.get("spdisplays_metal"))
            .is_some();
        if metal {
            let model = item
                .get("sppci_model")
                .and_then(|v| v.as_str())
                .unwrap_or("Apple Metal GPU")
                .to_string();
            gpus.push(GpuInfo {
                vendor: "Apple".to_string(),
                model,
                memory_total: total_system_mem,
                memory_available: avail_system_mem,
                utilization: None,
                supported_backends: vec!["metal".to_string()],
            });
        }
    }
    gpus
}

pub fn discover_all_gpus(total_mem: u64, avail_mem: u64) -> Vec<GpuInfo> {
    let mut gpus = probe_nvidia_gpus();
    gpus.extend(probe_rocm_gpus());
    #[cfg(target_os = "macos")]
    gpus.extend(probe_metal_gpus(total_mem, avail_mem));
    let _ = (total_mem, avail_mem);
    gpus
}

pub fn discover_capabilities(
    worker_id: &str,
    limits: WorkerLimits,
    status: &str,
    wasm_available: bool,
) -> (WorkerCapabilities, HardwareDiscovery) {
    let mut sys = System::new_all();
    sys.refresh_cpu_usage();
    std::thread::sleep(std::time::Duration::from_millis(120));
    sys.refresh_cpu_usage();
    sys.refresh_memory();

    let hostname = System::host_name().unwrap_or_else(|| "unknown-host".to_string());
    let operating_system = std::env::consts::OS.to_string();
    let architecture = std::env::consts::ARCH.to_string();

    let cpus = sys.cpus();
    let cpu_cores = (cpus.len() as u32).max(1);
    let cpu_model = cpus
        .first()
        .map(|c| c.brand().trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Unknown CPU".to_string());
    let cpu_utilization = (sys.global_cpu_usage() as f64).clamp(0.0, 100.0);

    let total_mem = sys.total_memory().max(1);
    let available_mem = sys.available_memory().min(total_mem);
    let mem_utilization =
        (((total_mem - available_mem) as f64 / total_mem as f64) * 100.0).clamp(0.0, 100.0);

    let gpus = if limits.gpu_enabled {
        discover_all_gpus(total_mem, available_mem)
    } else {
        Vec::new()
    };

    let (python_executable, python_version, numpy_version) = probe_python_with_numpy();
    let container_runtime = probe_container_runtime();

    let mut supported_runtimes = Vec::new();
    if python_executable.is_some() {
        supported_runtimes.push("python".to_string());
        if limits.gpu_enabled && !gpus.is_empty() {
            supported_runtimes.push("gpu".to_string());
        }
    }
    if wasm_available {
        supported_runtimes.push("wasm".to_string());
    }
    if container_runtime.is_some() {
        supported_runtimes.push("container".to_string());
    }

    let caps = WorkerCapabilities {
        worker_id: worker_id.to_string(),
        hostname,
        operating_system,
        architecture,
        cpu: CpuInfo {
            model: cpu_model,
            cores: cpu_cores,
            utilization: (cpu_utilization * 100.0).round() / 100.0,
        },
        memory: MemoryInfo {
            total: total_mem,
            available: available_mem,
            utilization: (mem_utilization * 100.0).round() / 100.0,
        },
        gpus,
        supported_runtimes,
        status: status.to_string(),
        limits: Some(limits),
        system_telemetry: None,
    };

    let discovery = HardwareDiscovery {
        python_executable,
        python_version,
        numpy_version,
        container_runtime,
    };

    (caps, discovery)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discovers_real_host_hardware() {
        let limits = WorkerLimits {
            cpu_limit_percent: Some(50.0),
            memory_limit_bytes: Some(2 * 1024 * 1024 * 1024),
            gpu_enabled: false,
        };
        let (caps, _disc) = discover_capabilities("test-worker-1", limits, "online", true);
        assert_eq!(caps.worker_id, "test-worker-1");
        assert!(caps.cpu.cores >= 1);
        assert!(caps.memory.total > 0);
        assert!(!caps.hostname.is_empty());
        assert!(caps.supported_runtimes.contains(&"wasm".to_string()));
        assert!(caps.gpus.is_empty());
    }
}
