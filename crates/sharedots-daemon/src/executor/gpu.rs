use super::{ExecutionOutput, ExecutorError};
use crate::protocol::TaskManifest;

pub struct GpuExecutor;

impl GpuExecutor {
    pub fn new() -> Self {
        Self
    }

    pub async fn execute(&self, manifest: &TaskManifest) -> Result<ExecutionOutput, ExecutorError> {
        Err(ExecutorError::NotImplemented(format!(
            "Dedicated GPU executor is not implemented yet (task {})",
            manifest.task_id
        )))
    }
}
