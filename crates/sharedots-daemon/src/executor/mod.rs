pub mod container;
pub mod gpu;
pub mod python;
pub mod wasm;

use crate::protocol::TaskManifest;
use anyhow::Result;
use std::path::PathBuf;
use tokio::sync::{mpsc, watch};

#[derive(Debug, Clone)]
pub struct LogEvent {
    pub stream: String,
    pub line: String,
}

#[derive(Debug)]
pub struct ExecutionOutput {
    pub exit_code: i32,
    pub output_path: Option<PathBuf>,
    pub compute_ms: u64,
}

pub struct TaskRunContext {
    pub work_dir: PathBuf,
    pub input_dir: PathBuf,
    pub output_path: PathBuf,
    pub memory_limit_bytes: Option<u64>,
    pub gpu_enabled: bool,
    pub log_tx: mpsc::UnboundedSender<LogEvent>,
    pub cancel_rx: watch::Receiver<bool>,
}

#[derive(Debug, thiserror::Error)]
pub enum ExecutorError {
    #[error("NOT_IMPLEMENTED: {0}")]
    NotImplemented(String),
    #[error("TIMEOUT: {0}")]
    Timeout(String),
    #[error("CANCELLED: {0}")]
    Cancelled(String),
    #[error("EXECUTION_FAILED: {0}")]
    ExecutionFailed(String),
}

impl ExecutorError {
    pub fn error_code(&self) -> &'static str {
        match self {
            ExecutorError::NotImplemented(_) => "NOT_IMPLEMENTED",
            ExecutorError::Timeout(_) => "TIMEOUT",
            ExecutorError::Cancelled(_) => "CANCELLED",
            ExecutorError::ExecutionFailed(_) => "EXECUTION_FAILED",
        }
    }

    pub fn is_retryable(&self) -> bool {
        matches!(self, ExecutorError::ExecutionFailed(_))
    }
}

pub struct ExecutorRegistry {
    pub python: Option<python::PythonExecutor>,
    pub wasm: wasm::WasmExecutor,
    pub container: container::ContainerExecutor,
    pub gpu: gpu::GpuExecutor,
}

impl ExecutorRegistry {
    pub fn new(
        python_executable: Option<PathBuf>,
        container_runtime: Option<container::ContainerRuntimeInfo>,
    ) -> Self {
        Self {
            python: python_executable.map(python::PythonExecutor::new),
            wasm: wasm::WasmExecutor::new(),
            container: container::ContainerExecutor::new(container_runtime),
            gpu: gpu::GpuExecutor::new(),
        }
    }

    pub async fn execute(
        &self,
        manifest: &TaskManifest,
        ctx: TaskRunContext,
    ) -> std::result::Result<ExecutionOutput, ExecutorError> {
        match manifest.runtime.as_str() {
            "python" => {
                let Some(py) = &self.python else {
                    return Err(ExecutorError::ExecutionFailed(
                        "Python + NumPy runtime is not available on this worker".to_string(),
                    ));
                };
                py.execute(manifest, ctx).await
            }
            "wasm" => self.wasm.execute(manifest, ctx).await,
            "container" => self.container.execute(manifest, ctx).await,
            "gpu" => self.gpu.execute(manifest, ctx, self.python.as_ref()).await,
            other => Err(ExecutorError::NotImplemented(format!(
                "runtime '{}' is not implemented yet",
                other
            ))),
        }
    }
}

pub fn write_task_metadata(manifest: &TaskManifest, ctx: &TaskRunContext) -> Result<PathBuf> {
    let meta_path = ctx.work_dir.join("task_meta.json");
    let meta = serde_json::json!({
        "jobId": manifest.job_id,
        "taskId": manifest.task_id,
        "roomId": manifest.room_id,
        "attempt": manifest.attempt,
        "entrypoint": manifest.entrypoint,
        "args": manifest.args,
        "inputDir": ctx.input_dir,
        "outputPath": ctx.output_path,
        "inputs": manifest.inputs,
        "metadata": manifest.metadata,
    });
    std::fs::write(&meta_path, serde_json::to_string_pretty(&meta)?)?;
    Ok(meta_path)
}
