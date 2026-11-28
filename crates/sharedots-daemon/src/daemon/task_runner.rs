use crate::executor::{ExecutorRegistry, LogEvent, TaskRunContext};
use crate::networking::artifacts::ArtifactClient;
use crate::protocol::{
    create_envelope, encode_envelope, now_ms, verify_task_manifest, JobLogPayload,
    TaskAssignPayload, TaskCompletedPayload, TaskFailedPayload, TaskStartedPayload,
};
use crate::scheduler::LocalResourceGuard;
use crate::worker::WorkerConfig;
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::sync::Arc;
use std::time::Instant;
use tokio::sync::{mpsc, watch, Mutex};
use tracing::{error, info, warn};

pub type TaskCancelEntry = (String, watch::Sender<bool>);
pub type CancelMap = Arc<Mutex<HashMap<String, TaskCancelEntry>>>;

pub fn spawn_task_execution(
    assign: TaskAssignPayload,
    config: WorkerConfig,
    executors: Arc<ExecutorRegistry>,
    resource_guard: Arc<LocalResourceGuard>,
    artifact_client: ArtifactClient,
    out_tx: mpsc::UnboundedSender<Vec<u8>>,
    cancel_map: CancelMap,
) {
    tokio::spawn(async move {
        let manifest = assign.manifest;
        let task_id = manifest.task_id.clone();
        let job_id = manifest.job_id.clone();
        let attempt = manifest.attempt;
        let overall_start = Instant::now();

        if !verify_task_manifest(&config.room_secret, &manifest, &assign.signature) {
            error!(task_id = %task_id, "Task manifest HMAC-SHA256 verification failed!");
            send_task_failed(
                &out_tx,
                &config.worker_id,
                &job_id,
                &task_id,
                attempt,
                "INVALID_SIGNATURE",
                "Task manifest HMAC signature verification failed",
                false,
            );
            return;
        }

        if !resource_guard.try_reserve(
            &task_id,
            manifest.resources.cpu,
            manifest.resources.memory_bytes,
        ) {
            warn!(task_id = %task_id, "Local resource guard rejected task (capacity full)");
            send_task_failed(
                &out_tx,
                &config.worker_id,
                &job_id,
                &task_id,
                attempt,
                "NO_ELIGIBLE_WORKER",
                "Worker local resource limits currently full",
                true,
            );
            return;
        }

        let (cancel_tx, cancel_rx) = watch::channel(false);
        {
            let mut map = cancel_map.lock().await;
            map.insert(task_id.clone(), (job_id.clone(), cancel_tx));
        }

        let started_payload = TaskStartedPayload {
            job_id: job_id.clone(),
            task_id: task_id.clone(),
            worker_id: config.worker_id.clone(),
            attempt,
            started_at: now_ms(),
        };
        if let Ok(env) = create_envelope("task.started", &config.worker_id, &started_payload) {
            if let Ok(bytes) = encode_envelope(&env) {
                let _ = out_tx.send(bytes);
            }
        }

        let task_dir = config
            .work_dir
            .join("tasks")
            .join(format!("{}-attempt-{}", task_id, attempt));
        let input_dir = task_dir.join("inputs");
        let output_dir = task_dir.join("outputs");
        let output_path = output_dir.join(&manifest.output_filename);

        if let Err(err) =
            fs::create_dir_all(&input_dir).and_then(|_| fs::create_dir_all(&output_dir))
        {
            cleanup_task(&resource_guard, &cancel_map, &task_id, &task_dir).await;
            send_task_failed(
                &out_tx,
                &config.worker_id,
                &job_id,
                &task_id,
                attempt,
                "EXECUTION_FAILED",
                &format!("failed to prepare task workspace: {}", err),
                true,
            );
            return;
        }

        let dl_start = Instant::now();
        for artifact in &manifest.inputs {
            let dest = input_dir.join(&artifact.filename);
            if let Err(err) = artifact_client.fetch_to_path(artifact, &dest).await {
                error!(task_id = %task_id, artifact_id = %artifact.artifact_id, error = %err, "Artifact download failed");
                cleanup_task(&resource_guard, &cancel_map, &task_id, &task_dir).await;
                let code = if err.to_string().contains("ARTIFACT_CORRUPT") {
                    "ARTIFACT_CORRUPT"
                } else {
                    "EXECUTION_FAILED"
                };
                send_task_failed(
                    &out_tx,
                    &config.worker_id,
                    &job_id,
                    &task_id,
                    attempt,
                    code,
                    &format!("artifact download failed: {}", err),
                    true,
                );
                return;
            }
        }
        let download_ms = dl_start.elapsed().as_millis() as u64;

        let (log_tx, mut log_rx) = mpsc::unbounded_channel::<LogEvent>();
        let log_out_tx = out_tx.clone();
        let log_worker_id = config.worker_id.clone();
        let log_job_id = job_id.clone();
        let log_task_id = task_id.clone();
        let log_forwarder = tokio::spawn(async move {
            while let Some(ev) = log_rx.recv().await {
                let truncated = if ev.line.len() > 4096 {
                    format!("{}...[truncated]", &ev.line[..4096])
                } else {
                    ev.line
                };
                let payload = JobLogPayload {
                    job_id: log_job_id.clone(),
                    task_id: log_task_id.clone(),
                    worker_id: log_worker_id.clone(),
                    stream: ev.stream,
                    line: truncated,
                    ts: now_ms(),
                };
                if let Ok(env) = create_envelope("job.log", &log_worker_id, &payload) {
                    if let Ok(bytes) = encode_envelope(&env) {
                        let _ = log_out_tx.send(bytes);
                    }
                }
            }
        });

        let ctx = TaskRunContext {
            work_dir: task_dir.clone(),
            input_dir: input_dir.clone(),
            output_path: output_path.clone(),
            memory_limit_bytes: config.memory_limit_bytes,
            gpu_enabled: config.gpu_enabled && manifest.resources.gpu != "none",
            log_tx,
            cancel_rx,
        };

        let exec_res = executors.execute(&manifest, ctx).await;
        let _ = log_forwarder.await;

        match exec_res {
            Ok(exec_out) => {
                let ul_start = Instant::now();
                let uploaded_ref = if let Some(out_file) = exec_out.output_path {
                    match artifact_client
                        .upload_file(&out_file, &manifest.output_filename, &job_id)
                        .await
                    {
                        Ok(art_ref) => Some(art_ref),
                        Err(err) => {
                            error!(task_id = %task_id, error = %err, "Failed to upload output artifact");
                            cleanup_task(&resource_guard, &cancel_map, &task_id, &task_dir).await;
                            send_task_failed(
                                &out_tx,
                                &config.worker_id,
                                &job_id,
                                &task_id,
                                attempt,
                                "EXECUTION_FAILED",
                                &format!("output upload failed: {}", err),
                                true,
                            );
                            return;
                        }
                    }
                } else {
                    None
                };
                let upload_ms = ul_start.elapsed().as_millis() as u64;
                let duration_ms = overall_start.elapsed().as_millis() as u64;

                cleanup_task(&resource_guard, &cancel_map, &task_id, &task_dir).await;

                let completed = TaskCompletedPayload {
                    job_id: job_id.clone(),
                    task_id: task_id.clone(),
                    worker_id: config.worker_id.clone(),
                    attempt,
                    duration_ms,
                    download_ms,
                    compute_ms: exec_out.compute_ms,
                    upload_ms,
                    output: uploaded_ref,
                    exit_code: exec_out.exit_code,
                };
                if let Ok(env) = create_envelope("task.completed", &config.worker_id, &completed) {
                    if let Ok(bytes) = encode_envelope(&env) {
                        let _ = out_tx.send(bytes);
                    }
                }
                info!(
                    task_id = %task_id,
                    duration_ms,
                    download_ms,
                    compute_ms = exec_out.compute_ms,
                    upload_ms,
                    "Task completed successfully"
                );
            }
            Err(err) => {
                warn!(task_id = %task_id, code = err.error_code(), error = %err, "Task execution failed");
                cleanup_task(&resource_guard, &cancel_map, &task_id, &task_dir).await;
                send_task_failed(
                    &out_tx,
                    &config.worker_id,
                    &job_id,
                    &task_id,
                    attempt,
                    err.error_code(),
                    &err.to_string(),
                    err.is_retryable(),
                );
            }
        }
    });
}

async fn cleanup_task(
    resource_guard: &LocalResourceGuard,
    cancel_map: &CancelMap,
    task_id: &str,
    task_dir: &Path,
) {
    resource_guard.release(task_id);
    {
        let mut map = cancel_map.lock().await;
        map.remove(task_id);
    }
    if task_dir.exists() {
        let _ = fs::remove_dir_all(task_dir);
    }
}

#[allow(clippy::too_many_arguments)]
fn send_task_failed(
    out_tx: &mpsc::UnboundedSender<Vec<u8>>,
    worker_id: &str,
    job_id: &str,
    task_id: &str,
    attempt: u32,
    code: &str,
    message: &str,
    retryable: bool,
) {
    let payload = TaskFailedPayload {
        job_id: job_id.to_string(),
        task_id: task_id.to_string(),
        worker_id: worker_id.to_string(),
        attempt,
        code: code.to_string(),
        message: message.to_string(),
        retryable,
    };
    if let Ok(env) = create_envelope("task.failed", worker_id, &payload) {
        if let Ok(bytes) = encode_envelope(&env) {
            let _ = out_tx.send(bytes);
        }
    }
}
