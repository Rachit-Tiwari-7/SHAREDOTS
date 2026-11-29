use super::{write_task_metadata, ExecutionOutput, ExecutorError, LogEvent, TaskRunContext};
use crate::protocol::TaskManifest;
use std::process::Stdio;
use std::time::{Duration, Instant};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tracing::{debug, info, warn};

#[derive(Debug, Clone)]
pub struct ContainerRuntimeInfo {
    pub binary: String,
    pub nvidia_toolkit_available: bool,
}

/// Probe host container runtime (docker or podman) honestly.
/// Only reports available when the container daemon responds cleanly to `info`.
pub fn probe_container_runtime() -> Option<ContainerRuntimeInfo> {
    for bin in ["docker", "podman"] {
        let mut cmd = std::process::Command::new(bin);
        cmd.args(["info", "--format", "{{json .Runtimes}}"]);
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x08000000);
        }
        let out = cmd.output();
        if let Ok(res) = out {
            if res.status.success() {
                let stdout = String::from_utf8_lossy(&res.stdout).to_lowercase();
                let nvidia_toolkit_available = stdout.contains("nvidia");
                info!(
                    binary = bin,
                    nvidia_toolkit_available,
                    "Verified host OCI container runtime"
                );
                return Some(ContainerRuntimeInfo {
                    binary: bin.to_string(),
                    nvidia_toolkit_available,
                });
            }
        }
    }
    None
}

pub struct ContainerExecutor {
    runtime: Option<ContainerRuntimeInfo>,
}

impl ContainerExecutor {
    pub fn new(runtime: Option<ContainerRuntimeInfo>) -> Self {
        Self { runtime }
    }

    pub async fn execute(
        &self,
        manifest: &TaskManifest,
        mut ctx: TaskRunContext,
    ) -> Result<ExecutionOutput, ExecutorError> {
        let Some(rt) = &self.runtime else {
            return Err(ExecutorError::NotImplemented(format!(
                "No running OCI container daemon (docker/podman) detected on this worker for task {}",
                manifest.task_id
            )));
        };

        let image = manifest
            .metadata
            .as_ref()
            .and_then(|m| m.get("image"))
            .and_then(|v| v.as_str())
            .ok_or_else(|| {
                ExecutorError::ExecutionFailed(
                    "Container task must specify metadata.image (e.g. 'python:3.11-slim')".to_string(),
                )
            })?;

        if manifest.resources.gpu == "required" && !rt.nvidia_toolkit_available {
            return Err(ExecutorError::ExecutionFailed(
                "Container task requires GPU, but host OCI runtime lacks NVIDIA Container Toolkit / CDI support".to_string(),
            ));
        }

        let _ = write_task_metadata(manifest, &ctx);
        let output_dir = ctx
            .output_path
            .parent()
            .ok_or_else(|| ExecutorError::ExecutionFailed("invalid output path".to_string()))?;
        std::fs::create_dir_all(output_dir).map_err(|e| {
            ExecutorError::ExecutionFailed(format!("failed to create output dir: {e}"))
        })?;

        let container_name = format!(
            "sharedots-{}",
            manifest.task_id.replace(|c: char| !c.is_ascii_alphanumeric() && c != '-', "-")
        );

        let mem_bytes = match ctx.memory_limit_bytes {
            Some(cap) => manifest.resources.memory_bytes.min(cap),
            None => manifest.resources.memory_bytes,
        }
        .max(64 * 1024 * 1024);

        let mut cmd = Command::new(&rt.binary);
        #[cfg(windows)]
        cmd.creation_flags(0x08000000);
        cmd.args([
            "run",
            "--rm",
            "--name",
            &container_name,
            "--network=none",
            "--cpus",
            &format!("{:.2}", manifest.resources.cpu.max(0.25)),
            "--memory",
            &format!("{}b", mem_bytes),
            "-v",
            &format!("{}:/workspace/input:ro", normalize_volume_mount_path(&ctx.input_dir)),
            "-v",
            &format!("{}:/workspace/output:rw", normalize_volume_mount_path(output_dir)),
            "-w",
            "/workspace/input",
            "-e",
            "SHAREDOTS_INPUT_DIR=/workspace/input",
            "-e",
            &format!("SHAREDOTS_OUTPUT_PATH=/workspace/output/{}", manifest.output_filename),
        ]);

        if manifest.resources.gpu == "required" && rt.nvidia_toolkit_available {
            cmd.args(["--gpus", "all"]);
        }

        for (k, v) in &manifest.env {
            cmd.args(["-e", &format!("{}={}", k, v)]);
        }

        cmd.arg(image);
        if !manifest.entrypoint.is_empty() {
            cmd.arg(&manifest.entrypoint);
        }
        cmd.args(&manifest.args);
        cmd.stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);

        let start = Instant::now();
        let mut child = cmd.spawn().map_err(|e| {
            ExecutorError::ExecutionFailed(format!("failed to spawn {} container: {e}", rt.binary))
        })?;

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();
        let log_out = ctx.log_tx.clone();
        let out_task = tokio::spawn(async move {
            if let Some(s) = stdout {
                let mut reader = BufReader::new(s).lines();
                while let Ok(Some(line)) = reader.next_line().await {
                    let _ = log_out.send(LogEvent {
                        stream: "stdout".to_string(),
                        line,
                    });
                }
            }
        });
        let log_err = ctx.log_tx.clone();
        let err_task = tokio::spawn(async move {
            if let Some(s) = stderr {
                let mut reader = BufReader::new(s).lines();
                while let Ok(Some(line)) = reader.next_line().await {
                    let _ = log_err.send(LogEvent {
                        stream: "stderr".to_string(),
                        line,
                    });
                }
            }
        });

        let timeout = Duration::from_secs(manifest.timeout_sec.max(1));
        let sleep_timeout = tokio::time::sleep(timeout);
        tokio::pin!(sleep_timeout);

        let bin_for_kill = rt.binary.clone();
        let wait_result = tokio::select! {
            status = child.wait() => {
                status.map_err(|e| ExecutorError::ExecutionFailed(format!("container wait error: {e}")))
            }
            _ = &mut sleep_timeout => {
                warn!(task_id = %manifest.task_id, container = %container_name, "Container timed out; force-removing");
                let mut rm_cmd = Command::new(&bin_for_kill);
                rm_cmd.args(["rm", "-f", &container_name]);
                #[cfg(windows)]
                rm_cmd.creation_flags(0x08000000);
                let _ = rm_cmd.status().await;
                let _ = child.kill().await;
                Err(ExecutorError::Timeout(format!("container exceeded timeout of {}s", manifest.timeout_sec)))
            }
            _ = wait_for_cancel(&mut ctx.cancel_rx) => {
                warn!(task_id = %manifest.task_id, container = %container_name, "Container cancelled; force-removing");
                let mut rm_cmd = Command::new(&bin_for_kill);
                rm_cmd.args(["rm", "-f", &container_name]);
                #[cfg(windows)]
                rm_cmd.creation_flags(0x08000000);
                let _ = rm_cmd.status().await;
                let _ = child.kill().await;
                Err(ExecutorError::Cancelled("container task cancelled".to_string()))
            }
        };

        let _ = out_task.await;
        let _ = err_task.await;
        let compute_ms = start.elapsed().as_millis() as u64;

        let status = wait_result?;
        let exit_code = status.code().unwrap_or(-1);
        if !status.success() {
            return Err(ExecutorError::ExecutionFailed(format!(
                "container exited with status {}",
                exit_code
            )));
        }

        debug!(task_id = %manifest.task_id, compute_ms, "Container task completed");
        let output_path = if ctx.output_path.exists() {
            Some(ctx.output_path)
        } else {
            None
        };
        Ok(ExecutionOutput {
            exit_code,
            output_path,
            compute_ms,
        })
    }
}

async fn wait_for_cancel(rx: &mut tokio::sync::watch::Receiver<bool>) {
    if *rx.borrow() {
        return;
    }
    while rx.changed().await.is_ok() {
        if *rx.borrow() {
            return;
        }
    }
    std::future::pending::<()>().await;
}

fn normalize_volume_mount_path(path: &std::path::Path) -> String {
    let raw = path.to_string_lossy();
    let s = raw.strip_prefix(r"\\?\").unwrap_or(&raw);
    #[cfg(windows)]
    {
        let normalized = s.replace('\\', "/");
        let bytes = normalized.as_bytes();
        if bytes.len() >= 2 && bytes[1] == b':' && (bytes[0] as char).is_ascii_alphabetic() {
            let drive = (bytes[0] as char).to_ascii_lowercase();
            let rest = &normalized[2..];
            if rest.starts_with('/') {
                format!("/{drive}{rest}")
            } else {
                format!("/{drive}/{rest}")
            }
        } else {
            normalized
        }
    }
    #[cfg(not(windows))]
    {
        s.to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn test_normalize_volume_mount_path() {
        #[cfg(windows)]
        {
            let p1 = Path::new(r"D:\Sharedots\inputs");
            assert_eq!(normalize_volume_mount_path(p1), "/d/Sharedots/inputs");

            let p2 = Path::new(r"\\?\C:\Users\app\outputs");
            assert_eq!(normalize_volume_mount_path(p2), "/c/Users/app/outputs");
        }
        #[cfg(not(windows))]
        {
            let p = Path::new("/var/run/sharedots/inputs");
            assert_eq!(normalize_volume_mount_path(p), "/var/run/sharedots/inputs");
        }
    }
}
