use super::{write_task_metadata, ExecutionOutput, ExecutorError, LogEvent, TaskRunContext};
use crate::protocol::TaskManifest;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tracing::{debug, info, warn};
use wasmtime::{Config, Engine, Linker, Module, Store, StoreLimits, StoreLimitsBuilder};
use wasmtime_wasi::p2::pipe::MemoryOutputPipe;
use wasmtime_wasi::preview1::{self, WasiP1Ctx};
use wasmtime_wasi::{DirPerms, FilePerms, WasiCtxBuilder};

const DEFAULT_WASM_FUEL: u64 = 10_000_000_000; // 10B instructions cap per task
const MAX_WASM_PIPE_BYTES: usize = 512 * 1024;

struct WasmStoreState {
    wasi: WasiP1Ctx,
    limits: StoreLimits,
}

/// Real sandboxed WebAssembly / WASI preview1 executor powered by embedded Wasmtime.
/// Runs inside `tokio::task::spawn_blocking` with:
/// - Strict linear memory cap via `StoreLimits`
/// - CPU instruction fuel metering (`consume_fuel`)
/// - Epoch-based wall-clock timeout and cancellation preemption (`epoch_interruption`)
/// - Filesystem isolation: ONLY `/input` (read-only) and `/output` (read-write) are preopened
/// - Zero host network sockets and zero host environment variable leakage
pub struct WasmExecutor {
    engine: Option<Arc<Engine>>,
}

impl WasmExecutor {
    pub fn new() -> Self {
        let mut config = Config::new();
        config.consume_fuel(true);
        config.epoch_interruption(true);

        match Engine::new(&config) {
            Ok(engine) => {
                info!("Initialized sandboxed Wasmtime WASI executor (fuel + epoch + memory limits)");
                Self {
                    engine: Some(Arc::new(engine)),
                }
            }
            Err(err) => {
                warn!(error = %err, "Failed to initialize Wasmtime engine");
                Self { engine: None }
            }
        }
    }

    pub fn is_available(&self) -> bool {
        self.engine.is_some()
    }

    pub async fn execute(
        &self,
        manifest: &TaskManifest,
        mut ctx: TaskRunContext,
    ) -> Result<ExecutionOutput, ExecutorError> {
        let Some(engine) = self.engine.as_ref().map(Arc::clone) else {
            return Err(ExecutorError::ExecutionFailed(
                "Wasmtime engine is not initialized on this worker".to_string(),
            ));
        };

        let module_path = ctx.input_dir.join(&manifest.entrypoint);
        if !module_path.exists() {
            return Err(ExecutorError::ExecutionFailed(format!(
                "WASM module '{}' not found in task input dir '{}'",
                manifest.entrypoint,
                ctx.input_dir.display()
            )));
        }

        let _ = write_task_metadata(manifest, &ctx);

        let output_dir = ctx
            .output_path
            .parent()
            .ok_or_else(|| ExecutorError::ExecutionFailed("invalid output path".to_string()))?
            .to_path_buf();
        std::fs::create_dir_all(&output_dir).map_err(|e| {
            ExecutorError::ExecutionFailed(format!("failed to prepare output dir: {e}"))
        })?;

        let timeout_sec = manifest.timeout_sec.max(1);
        let fuel_budget = manifest
            .metadata
            .as_ref()
            .and_then(|m| m.get("wasmFuel"))
            .and_then(|v| v.as_u64())
            .unwrap_or(DEFAULT_WASM_FUEL);

        let effective_mem_bytes = match ctx.memory_limit_bytes {
            Some(worker_cap) => manifest.resources.memory_bytes.min(worker_cap),
            None => manifest.resources.memory_bytes,
        }
        .clamp(16 * 1024 * 1024, 2 * 1024 * 1024 * 1024) as usize;

        let stdout_pipe = MemoryOutputPipe::new(MAX_WASM_PIPE_BYTES);
        let stderr_pipe = MemoryOutputPipe::new(MAX_WASM_PIPE_BYTES);

        let manifest_clone = manifest.clone();
        let input_dir = ctx.input_dir.clone();
        let engine_for_run = Arc::clone(&engine);
        let out_pipe_run = stdout_pipe.clone();
        let err_pipe_run = stderr_pipe.clone();

        let start = Instant::now();

        // Background epoch ticker & cancel watcher that interrupts WASM cleanly
        let engine_for_ticker = Arc::clone(&engine);
        let cancelled_flag = Arc::new(std::sync::atomic::AtomicBool::new(false));
        let cancelled_flag_watch = Arc::clone(&cancelled_flag);
        let ticker_handle = tokio::spawn(async move {
            let mut ticker = tokio::time::interval(Duration::from_millis(100));
            loop {
                tokio::select! {
                    _ = ticker.tick() => {
                        engine_for_ticker.increment_epoch();
                    }
                    _ = wait_for_cancel(&mut ctx.cancel_rx) => {
                        cancelled_flag_watch.store(true, std::sync::atomic::Ordering::SeqCst);
                        // Push epoch far past deadline to preempt immediately
                        for _ in 0..10_000 {
                            engine_for_ticker.increment_epoch();
                        }
                        break;
                    }
                }
            }
        });

        let blocking_res = tokio::task::spawn_blocking(move || -> Result<i32, String> {
            let module = Module::from_file(&engine_for_run, &module_path)
                .map_err(|e| format!("failed to compile WASM module '{}': {}", manifest_clone.entrypoint, e))?;

            let mut wasi_builder = WasiCtxBuilder::new();
            wasi_builder
                .stdout(out_pipe_run)
                .stderr(err_pipe_run)
                .arg(&manifest_clone.entrypoint)
                .args(&manifest_clone.args)
                .env("SHAREDOTS_INPUT_DIR", "/input")
                .env("SHAREDOTS_OUTPUT_DIR", "/output")
                .env(
                    "SHAREDOTS_OUTPUT_PATH",
                    format!("/output/{}", manifest_clone.output_filename),
                );

            for (k, v) in &manifest_clone.env {
                wasi_builder.env(k, v);
            }

            wasi_builder
                .preopened_dir(&input_dir, "/input", DirPerms::READ, FilePerms::READ)
                .map_err(|e| format!("failed to preopen /input: {e}"))?;
            wasi_builder
                .preopened_dir(&output_dir, "/output", DirPerms::all(), FilePerms::all())
                .map_err(|e| format!("failed to preopen /output: {e}"))?;

            let limits = StoreLimitsBuilder::new()
                .memory_size(effective_mem_bytes)
                .instances(16)
                .tables(16)
                .memories(4)
                .build();

            let state = WasmStoreState {
                wasi: wasi_builder.build_p1(),
                limits,
            };

            let mut store = Store::new(&engine_for_run, state);
            store.limiter(|s| &mut s.limits);
            store
                .set_fuel(fuel_budget)
                .map_err(|e| format!("failed to set WASM fuel: {e}"))?;
            store.set_epoch_deadline(timeout_sec.saturating_mul(10));

            let mut linker: Linker<WasmStoreState> = Linker::new(&engine_for_run);
            preview1::add_to_linker_sync(&mut linker, |s| &mut s.wasi)
                .map_err(|e| format!("failed to link WASI preview1: {e}"))?;

            let instance = linker
                .instantiate(&mut store, &module)
                .map_err(|e| format!("WASM instantiate error: {e}"))?;

            let start_fn = instance
                .get_typed_func::<(), ()>(&mut store, "_start")
                .map_err(|e| format!("WASM module missing WASI '_start' entrypoint: {e}"))?;

            match start_fn.call(&mut store, ()) {
                Ok(()) => Ok(0),
                Err(err) => {
                    if let Some(exit) = err.downcast_ref::<wasmtime_wasi::I32Exit>() {
                        Ok(exit.0)
                    } else if let Some(trap) = err.downcast_ref::<wasmtime::Trap>() {
                        match trap {
                            wasmtime::Trap::OutOfFuel => Err("WASM_OUT_OF_FUEL".to_string()),
                            wasmtime::Trap::Interrupt => Err("WASM_EPOCH_INTERRUPT".to_string()),
                            other => Err(format!("WASM trap: {other}")),
                        }
                    } else {
                        Err(format!("WASM trap: {err:#}"))
                    }
                }
            }
        })
        .await;

        ticker_handle.abort();
        let compute_ms = start.elapsed().as_millis() as u64;

        // Forward captured stdout & stderr lines to Coordinator job logs
        let stdout_bytes = stdout_pipe.contents();
        if !stdout_bytes.is_empty() {
            for line in String::from_utf8_lossy(&stdout_bytes).lines() {
                let _ = ctx.log_tx.send(LogEvent {
                    stream: "stdout".to_string(),
                    line: line.to_string(),
                });
            }
        }
        let stderr_bytes = stderr_pipe.contents();
        if !stderr_bytes.is_empty() {
            for line in String::from_utf8_lossy(&stderr_bytes).lines() {
                let _ = ctx.log_tx.send(LogEvent {
                    stream: "stderr".to_string(),
                    line: line.to_string(),
                });
            }
        }

        let inner = blocking_res
            .map_err(|e| ExecutorError::ExecutionFailed(format!("WASM worker task panic: {e}")))?;

        let exit_code = match inner {
            Ok(code) => code,
            Err(msg) => {
                if cancelled_flag.load(std::sync::atomic::Ordering::SeqCst) {
                    return Err(ExecutorError::Cancelled(
                        "WASM task was cancelled by coordinator".to_string(),
                    ));
                }
                if msg.contains("WASM_EPOCH_INTERRUPT") || msg.contains("epoch") {
                    return Err(ExecutorError::Timeout(format!(
                        "WASM task exceeded timeout of {}s",
                        timeout_sec
                    )));
                }
                if msg.contains("WASM_OUT_OF_FUEL") || msg.contains("fuel") {
                    return Err(ExecutorError::ExecutionFailed(format!(
                        "WASM task exhausted CPU fuel budget ({} instructions)",
                        fuel_budget
                    )));
                }
                return Err(ExecutorError::ExecutionFailed(msg));
            }
        };

        if exit_code != 0 {
            return Err(ExecutorError::ExecutionFailed(format!(
                "WASM module exited with non-zero WASI status {}",
                exit_code
            )));
        }

        debug!(task_id = %manifest.task_id, compute_ms, "Sandboxed WASM task completed");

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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::protocol::TaskResources;
    use std::collections::BTreeMap;
    use tokio::sync::{mpsc, watch};

    #[tokio::test]
    async fn executes_sandboxed_wasi_module_and_enforces_fuel_limit() {
        let exec = WasmExecutor::new();
        assert!(exec.is_available());

        let tmp = std::env::temp_dir().join(format!("sharedots-wasm-test-{}", uuid::Uuid::new_v4()));
        let input_dir = tmp.join("inputs");
        let output_dir = tmp.join("outputs");
        std::fs::create_dir_all(&input_dir).unwrap();
        std::fs::create_dir_all(&output_dir).unwrap();

        let wat = r#"
(module
  (import "wasi_snapshot_preview1" "fd_write"
    (func $fd_write (param i32 i32 i32 i32) (result i32)))
  (memory (export "memory") 1)
  (data (i32.const 8) "hello from wasmtime sandbox\n")
  (func (export "_start")
    (i32.store (i32.const 0) (i32.const 8))
    (i32.store (i32.const 4) (i32.const 28))
    (drop (call $fd_write
      (i32.const 1)
      (i32.const 0)
      (i32.const 1)
      (i32.const 100)))
  )
)
"#;
        std::fs::write(input_dir.join("hello.wat"), wat).unwrap();

        let (log_tx, mut log_rx) = mpsc::unbounded_channel();
        let (_cancel_tx, cancel_rx) = watch::channel(false);

        let manifest = TaskManifest {
            job_id: "job-wasm-1".to_string(),
            task_id: "task-wasm-1".to_string(),
            room_id: "room-1".to_string(),
            attempt: 1,
            runtime: "wasm".to_string(),
            entrypoint: "hello.wat".to_string(),
            args: vec![],
            env: BTreeMap::new(),
            inputs: vec![],
            output_filename: "out.txt".to_string(),
            timeout_sec: 10,
            resources: TaskResources {
                cpu: 1.0,
                memory_bytes: 64 * 1024 * 1024,
                gpu: "none".to_string(),
            },
            metadata: None,
        };

        let ctx = TaskRunContext {
            work_dir: tmp.clone(),
            input_dir: input_dir.clone(),
            output_path: output_dir.join("out.txt"),
            memory_limit_bytes: Some(128 * 1024 * 1024),
            gpu_enabled: false,
            log_tx,
            cancel_rx,
        };

        let out = exec.execute(&manifest, ctx).await.expect("wasm execution should succeed");
        assert_eq!(out.exit_code, 0);

        let mut lines = Vec::new();
        while let Ok(ev) = log_rx.try_recv() {
            lines.push(ev.line);
        }
        assert!(lines.iter().any(|l| l.contains("hello from wasmtime sandbox")));

        // Verify CPU fuel metering catches an infinite loop safely
        let loop_wat = r#"
(module
  (func (export "_start")
    (loop $inf (br $inf))
  )
)
"#;
        std::fs::write(input_dir.join("loop.wat"), loop_wat).unwrap();
        let (log_tx2, _log_rx2) = mpsc::unbounded_channel();
        let (_cancel_tx2, cancel_rx2) = watch::channel(false);
        let loop_manifest = TaskManifest {
            entrypoint: "loop.wat".to_string(),
            metadata: Some(serde_json::json!({ "wasmFuel": 10000 })),
            ..manifest
        };
        let loop_ctx = TaskRunContext {
            work_dir: tmp.clone(),
            input_dir,
            output_path: output_dir.join("loop.txt"),
            memory_limit_bytes: Some(64 * 1024 * 1024),
            gpu_enabled: false,
            log_tx: log_tx2,
            cancel_rx: cancel_rx2,
        };
        let err = exec.execute(&loop_manifest, loop_ctx).await.unwrap_err();
        assert!(err.to_string().contains("fuel"), "expected fuel trap, got: {err}");

        let _ = std::fs::remove_dir_all(&tmp);
    }
}
