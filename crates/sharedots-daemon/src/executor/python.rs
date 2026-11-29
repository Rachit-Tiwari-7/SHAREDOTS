use super::{write_task_metadata, ExecutionOutput, ExecutorError, LogEvent, TaskRunContext};
use crate::protocol::TaskManifest;
use std::path::PathBuf;
use std::process::Stdio;
use std::time::{Duration, Instant};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tracing::{debug, warn};

pub struct PythonExecutor {
    python_path: PathBuf,
}

impl PythonExecutor {
    pub fn new(python_path: PathBuf) -> Self {
        Self { python_path }
    }

    pub async fn execute(
        &self,
        manifest: &TaskManifest,
        mut ctx: TaskRunContext,
    ) -> Result<ExecutionOutput, ExecutorError> {
        let script_raw = ctx.input_dir.join(&manifest.entrypoint);
        if !script_raw.exists() {
            return Err(ExecutorError::ExecutionFailed(format!(
                "entrypoint script '{}' not found in task input dir '{}'",
                manifest.entrypoint,
                ctx.input_dir.display()
            )));
        }

        let script_path = std::fs::canonicalize(&script_raw).unwrap_or(script_raw);
        let script_path = {
            let s = script_path.to_string_lossy();
            if let Some(stripped) = s.strip_prefix(r"\\?\") {
                PathBuf::from(stripped)
            } else {
                script_path
            }
        };

        let meta_path = write_task_metadata(manifest, &ctx)
            .map_err(|e| ExecutorError::ExecutionFailed(format!("failed to write task meta: {e}")))?;

        let mut cmd = Command::new(&self.python_path);
        cmd.arg("-u")
            .arg(&script_path)
            .args(&manifest.args)
            .current_dir(&ctx.work_dir)
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);
        #[cfg(windows)]
        cmd.creation_flags(0x08000000);

        // Scrub host environment to avoid leaking host secrets/tokens to task subprocesses
        cmd.env_clear();
        let allowlist: &[&str] = if cfg!(windows) {
            &[
                "PATH",
                "SYSTEMROOT",
                "SYSTEMDRIVE",
                "WINDIR",
                "COMSPEC",
                "PATHEXT",
                "TEMP",
                "TMP",
                "LOCALAPPDATA",
                "APPDATA",
                "USERPROFILE",
                "PROGRAMFILES",
                "PROGRAMDATA",
                "NUMBER_OF_PROCESSORS",
                "PROCESSOR_ARCHITECTURE",
                "VIRTUAL_ENV",
                "CONDA_PREFIX",
            ]
        } else {
            &["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "VIRTUAL_ENV", "CONDA_PREFIX"]
        };
        for key in allowlist {
            if let Ok(val) = std::env::var(key) {
                cmd.env(key, val);
            }
        }

        // Sandbox ML library & model download caches inside task directory unless overridden below
        let ml_cache_dir = ctx.work_dir.join(".ml-cache");
        let _ = std::fs::create_dir_all(&ml_cache_dir);
        cmd.env("KAGGLEHUB_CACHE", &ml_cache_dir);
        cmd.env("HF_HOME", ml_cache_dir.join("huggingface"));
        cmd.env("TORCH_HOME", ml_cache_dir.join("torch"));

        // Propagate or isolate GPU accelerator visibility based on worker contribution policy
        if ctx.gpu_enabled && manifest.resources.gpu != "none" {
            cmd.env("SHAREDOTS_GPU_ENABLED", "1");
            cmd.env("PYTORCH_ENABLE_MPS_FALLBACK", "1");
            for gpu_key in [
                "CUDA_VISIBLE_DEVICES",
                "CUDA_PATH",
                "CUDA_HOME",
                "ROCM_PATH",
                "HIP_VISIBLE_DEVICES",
                "HSA_OVERRIDE_GFX_VERSION",
                "NVIDIA_VISIBLE_DEVICES",
            ] {
                if let Ok(val) = std::env::var(gpu_key) {
                    cmd.env(gpu_key, val);
                }
            }
        } else {
            cmd.env("SHAREDOTS_GPU_ENABLED", "0");
            cmd.env("CUDA_VISIBLE_DEVICES", "");
            cmd.env("HIP_VISIBLE_DEVICES", "");
        }

        // Constrain BLAS/OpenMP thread pools to task's CPU allocation
        let threads = manifest.resources.cpu.ceil().max(1.0) as u32;
        let threads_str = threads.to_string();
        cmd.env("OMP_NUM_THREADS", &threads_str);
        cmd.env("OPENBLAS_NUM_THREADS", &threads_str);
        cmd.env("MKL_NUM_THREADS", &threads_str);
        cmd.env("NUMEXPR_NUM_THREADS", &threads_str);
        cmd.env("PYTHONUNBUFFERED", "1");

        // Sharedots execution contract environment variables
        cmd.env("SHAREDOTS_TASK_DIR", &ctx.work_dir);
        cmd.env("SHAREDOTS_INPUT_DIR", &ctx.input_dir);
        cmd.env("SHAREDOTS_OUTPUT_PATH", &ctx.output_path);
        cmd.env("SHAREDOTS_TASK_META", &meta_path);

        // Explicit task environment overrides from signed manifest
        for (k, v) in &manifest.env {
            cmd.env(k, v);
        }

        #[cfg(unix)]
        {
            cmd.process_group(0);
            if let Some(limit_bytes) = ctx.memory_limit_bytes {
                // Enforce hard RLIMIT_AS on Unix/Linux alongside the RSS watchdog
                let rlim = limit_bytes.max(128 * 1024 * 1024);
                unsafe {
                    cmd.pre_exec(move || {
                        let rl = libc::rlimit {
                            rlim_cur: rlim as libc::rlim_t,
                            rlim_max: rlim as libc::rlim_t,
                        };
                        let _ = libc::setrlimit(libc::RLIMIT_AS, &rl);
                        Ok(())
                    });
                }
            }
        }

        let start = Instant::now();
        let mut child = cmd.spawn().map_err(|e| {
            ExecutorError::ExecutionFailed(format!(
                "failed to spawn python '{}': {}",
                self.python_path.display(),
                e
            ))
        })?;

        let child_pid = child.id();
        debug!(pid = ?child_pid, task_id = %manifest.task_id, "Spawned Python task process");

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();

        let log_tx_out = ctx.log_tx.clone();
        let stdout_task = tokio::spawn(async move {
            if let Some(out) = stdout {
                let mut reader = BufReader::new(out).lines();
                while let Ok(Some(line)) = reader.next_line().await {
                    let _ = log_tx_out.send(LogEvent {
                        stream: "stdout".to_string(),
                        line,
                    });
                }
            }
        });

        let log_tx_err = ctx.log_tx.clone();
        let stderr_task = tokio::spawn(async move {
            if let Some(err) = stderr {
                let mut reader = BufReader::new(err).lines();
                while let Ok(Some(line)) = reader.next_line().await {
                    let _ = log_tx_err.send(LogEvent {
                        stream: "stderr".to_string(),
                        line,
                    });
                }
            }
        });

        let timeout = Duration::from_secs(manifest.timeout_sec.max(1));
        let sleep_timeout = tokio::time::sleep(timeout);
        tokio::pin!(sleep_timeout);

        let mem_limit = ctx.memory_limit_bytes;
        let mem_watch = monitor_child_memory(child_pid, mem_limit);
        tokio::pin!(mem_watch);

        let wait_result = tokio::select! {
            status = child.wait() => {
                match status {
                    Ok(s) => Ok(s),
                    Err(e) => Err(ExecutorError::ExecutionFailed(format!("failed waiting on process: {e}"))),
                }
            }
            _ = &mut sleep_timeout => {
                warn!(task_id = %manifest.task_id, pid = ?child_pid, timeout_sec = manifest.timeout_sec, "Task timed out; killing process group");
                kill_process_tree(child_pid).await;
                let _ = child.kill().await;
                Err(ExecutorError::Timeout(format!(
                    "task exceeded timeout of {}s",
                    manifest.timeout_sec
                )))
            }
            exceeded_bytes = &mut mem_watch => {
                warn!(task_id = %manifest.task_id, pid = ?child_pid, rss_bytes = exceeded_bytes, "Task exceeded memory limit; killing process group");
                kill_process_tree(child_pid).await;
                let _ = child.kill().await;
                Err(ExecutorError::ExecutionFailed(format!(
                    "task exceeded configured memory limit ({} bytes used)",
                    exceeded_bytes
                )))
            }
            _ = wait_for_cancel(&mut ctx.cancel_rx) => {
                warn!(task_id = %manifest.task_id, pid = ?child_pid, "Task cancelled; killing process group");
                kill_process_tree(child_pid).await;
                let _ = child.kill().await;
                Err(ExecutorError::Cancelled("task was cancelled by coordinator".to_string()))
            }
        };

        let _ = stdout_task.await;
        let _ = stderr_task.await;
        let compute_ms = start.elapsed().as_millis() as u64;

        let status = wait_result?;
        let code = status.code().unwrap_or(-1);
        if !status.success() {
            return Err(ExecutorError::ExecutionFailed(format!(
                "python process exited with code {}",
                code
            )));
        }

        let output_path = if ctx.output_path.exists() {
            Some(ctx.output_path)
        } else {
            None
        };

        Ok(ExecutionOutput {
            exit_code: code,
            output_path,
            compute_ms,
        })
    }
}

async fn monitor_child_memory(pid: Option<u32>, limit_bytes: Option<u64>) -> u64 {
    let (Some(pid), Some(limit)) = (pid, limit_bytes) else {
        return std::future::pending::<u64>().await;
    };
    let mut sys = sysinfo::System::new();
    let target_pid = sysinfo::Pid::from_u32(pid);
    let mut interval = tokio::time::interval(Duration::from_millis(500));
    loop {
        interval.tick().await;
        sys.refresh_processes(sysinfo::ProcessesToUpdate::Some(&[target_pid]), true);
        if let Some(proc_info) = sys.process(target_pid) {
            let rss = proc_info.memory();
            if rss > limit {
                return rss;
            }
        }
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

/// Kill the entire child process tree cleanly on both Windows and Unix.
async fn kill_process_tree(pid: Option<u32>) {
    let Some(pid) = pid else { return };
    #[cfg(windows)]
    {
        let _ = tokio::process::Command::new("taskkill")
            .args(["/F", "/T", "/PID", &pid.to_string()])
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .creation_flags(0x08000000)
            .status()
            .await;
    }
    #[cfg(unix)]
    {
        let pgid = format!("-{}", pid);
        let _ = tokio::process::Command::new("kill")
            .args(["-9", &pgid])
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::hardware::probe_python_with_numpy;
    use crate::protocol::{TaskManifest, TaskResources};
    use std::collections::BTreeMap;
    use tokio::sync::{mpsc, watch};
    use uuid::Uuid;

    #[tokio::test]
    async fn python_executor_propagates_and_masks_gpu_env() {
        let (Some(py_exe), _, _) = probe_python_with_numpy() else {
            return;
        };
        let exec = PythonExecutor::new(py_exe);
        let tmp = std::env::temp_dir().join(format!("sd-py-gpu-test-{}", Uuid::new_v4()));
        let input_dir = tmp.join("in");
        let work_dir = tmp.join("work");
        let output_dir = tmp.join("out");
        std::fs::create_dir_all(&input_dir).unwrap();
        std::fs::create_dir_all(&work_dir).unwrap();
        std::fs::create_dir_all(&output_dir).unwrap();

        let script = r#"import json, os
with open(os.environ["SHAREDOTS_OUTPUT_PATH"], "w") as f:
    json.dump({
        "gpu": os.environ.get("SHAREDOTS_GPU_ENABLED"),
        "cuda": os.environ.get("CUDA_VISIBLE_DEVICES"),
    }, f)
"#;
        std::fs::write(input_dir.join("check_gpu.py"), script).unwrap();

        let manifest = TaskManifest {
            job_id: "job-1".to_string(),
            task_id: "task-1".to_string(),
            room_id: "room-1".to_string(),
            attempt: 1,
            runtime: "python".to_string(),
            entrypoint: "check_gpu.py".to_string(),
            args: vec![],
            env: BTreeMap::new(),
            inputs: vec![],
            output_filename: "out.json".to_string(),
            timeout_sec: 15,
            resources: TaskResources {
                cpu: 1.0,
                memory_bytes: 256 * 1024 * 1024,
                gpu: "preferred".to_string(),
            },
            metadata: None,
        };

        let (log_tx, _log_rx) = mpsc::unbounded_channel();
        let (_cancel_tx, cancel_rx) = watch::channel(false);
        let out_enabled = output_dir.join("enabled.json");
        exec.execute(
            &manifest,
            TaskRunContext {
                work_dir: work_dir.clone(),
                input_dir: input_dir.clone(),
                output_path: out_enabled.clone(),
                memory_limit_bytes: Some(512 * 1024 * 1024),
                gpu_enabled: true,
                log_tx,
                cancel_rx,
            },
        )
        .await
        .expect("python task with gpu_enabled=true should pass");
        let parsed: serde_json::Value =
            serde_json::from_str(&std::fs::read_to_string(&out_enabled).unwrap()).unwrap();
        assert_eq!(parsed["gpu"], "1");

        let (log_tx2, _log_rx2) = mpsc::unbounded_channel();
        let (_cancel_tx2, cancel_rx2) = watch::channel(false);
        let out_disabled = output_dir.join("disabled.json");
        exec.execute(
            &manifest,
            TaskRunContext {
                work_dir,
                input_dir,
                output_path: out_disabled.clone(),
                memory_limit_bytes: Some(512 * 1024 * 1024),
                gpu_enabled: false,
                log_tx: log_tx2,
                cancel_rx: cancel_rx2,
            },
        )
        .await
        .expect("python task with gpu_enabled=false should pass");
        let parsed2: serde_json::Value =
            serde_json::from_str(&std::fs::read_to_string(&out_disabled).unwrap()).unwrap();
        assert_eq!(parsed2["gpu"], "0");
        assert_eq!(parsed2["cuda"], "");

        let _ = std::fs::remove_dir_all(&tmp);
    }
}
