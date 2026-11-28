use super::python::PythonExecutor;
use super::{ExecutionOutput, ExecutorError, LogEvent, TaskRunContext};
use crate::protocol::TaskManifest;

pub struct GpuExecutor;

impl GpuExecutor {
    pub fn new() -> Self {
        Self
    }

    /// Execute GPU workloads via the verified Python/PyTorch/CUDA/ROCm/Metal toolchain
    /// whenever host GPU sharing is enabled for the task.
    pub async fn execute(
        &self,
        manifest: &TaskManifest,
        ctx: TaskRunContext,
        python: Option<&PythonExecutor>,
    ) -> Result<ExecutionOutput, ExecutorError> {
        if !ctx.gpu_enabled {
            return Err(ExecutorError::ExecutionFailed(format!(
                "GPU execution is disabled by worker hardware limits for task {}",
                manifest.task_id
            )));
        }

        let Some(py) = python else {
            return Err(ExecutorError::ExecutionFailed(format!(
                "GPU runtime requires a verified Python environment on worker (task {})",
                manifest.task_id
            )));
        };

        let _ = ctx.log_tx.send(LogEvent {
            stream: "stdout".to_string(),
            line: format!(
                "[sharedots-gpu] Dispatching task {} with host GPU acceleration enabled",
                manifest.task_id
            ),
        });

        py.execute(manifest, ctx).await
    }
}
