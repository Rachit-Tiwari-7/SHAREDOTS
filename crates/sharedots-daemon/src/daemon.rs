use crate::executor::{ExecutorRegistry, LogEvent, TaskRunContext};
use crate::hardware::discover_capabilities;
use crate::monitoring::ResourceMonitor;
use crate::networking::artifacts::ArtifactClient;
use crate::networking::{compute_backoff, connect_authenticated_ws};
use crate::protocol::{
    create_envelope, decode_envelope, encode_envelope, now_ms, verify_task_manifest,
    JobCancelPayload, JobLogPayload, TaskAssignPayload, TaskCompletedPayload, TaskFailedPayload,
    TaskStartedPayload, WorkerHeartbeatPayload, WorkerLimits, WorkerRegisterPayload,
};
use crate::scheduler::LocalResourceGuard;
use crate::worker::WorkerConfig;
use anyhow::Result;
use futures_util::{SinkExt, StreamExt};
use std::collections::HashMap;
use std::fs;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::{mpsc, watch, Mutex};
use tokio_tungstenite::tungstenite::Message;
use tracing::{error, info, warn};

type TaskCancelEntry = (String, watch::Sender<bool>);
type CancelMap = Arc<Mutex<HashMap<String, TaskCancelEntry>>>;

async fn wait_for_os_shutdown() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{signal, SignalKind};
        if let Ok(mut term) = signal(SignalKind::terminate()) {
            tokio::select! {
                _ = tokio::signal::ctrl_c() => {},
                _ = term.recv() => {},
            }
        } else {
            let _ = tokio::signal::ctrl_c().await;
        }
    }
    #[cfg(not(unix))]
    {
        let _ = tokio::signal::ctrl_c().await;
    }
}

async fn wait_for_shutdown(shutdown_rx: &mut Option<watch::Receiver<bool>>) {
    if let Some(ref mut rx) = shutdown_rx {
        tokio::select! {
            _ = wait_for_os_shutdown() => {},
            _ = rx.changed() => {},
        }
    } else {
        wait_for_os_shutdown().await;
    }
}

pub async fn run_daemon(config: WorkerConfig) -> Result<()> {
    run_daemon_with_shutdown(config, None).await
}

pub async fn run_daemon_with_shutdown(
    config: WorkerConfig,
    mut shutdown_rx: Option<watch::Receiver<bool>>,
) -> Result<()> {
    fs::create_dir_all(&config.state_dir)?;
    fs::create_dir_all(&config.work_dir)?;
    fs::create_dir_all(&config.cache_dir)?;
    fs::write(
        config.state_dir.join("daemon.pid"),
        std::process::id().to_string(),
    )?;

    if config.coordinator_url.starts_with("http://") || config.coordinator_url.starts_with("ws://") {
        warn!(
            coordinator = %config.coordinator_url,
            "Connecting over unencrypted HTTP/WS. Use HTTPS/WSS with TLS in production deployments."
        );
    }

    let limits = WorkerLimits {
        cpu_limit_percent: config.cpu_limit_percent,
        memory_limit_bytes: config.memory_limit_bytes,
        gpu_enabled: config.gpu_enabled,
    };

    let probe_wasm = crate::executor::wasm::WasmExecutor::new().is_available();
    let (caps, discovery) = discover_capabilities(&config.worker_id, limits.clone(), "online", probe_wasm);
    info!(
        worker_id = %caps.worker_id,
        hostname = %caps.hostname,
        os = %caps.operating_system,
        arch = %caps.architecture,
        cpu_model = %caps.cpu.model,
        cpu_cores = caps.cpu.cores,
        mem_total_mb = caps.memory.total / (1024 * 1024),
        gpus = caps.gpus.len(),
        runtimes = ?caps.supported_runtimes,
        python_path = ?discovery.python_executable,
        python_version = ?discovery.python_version,
        numpy_version = ?discovery.numpy_version,
        container_runtime = ?discovery.container_runtime.as_ref().map(|c| &c.binary),
        "Hardware discovery completed"
    );

    let executors = Arc::new(ExecutorRegistry::new(
        discovery.python_executable.clone(),
        discovery.container_runtime.clone(),
    ));
    let resource_guard = Arc::new(LocalResourceGuard::new(
        caps.cpu.cores,
        caps.memory.total,
        config.cpu_limit_percent,
        config.memory_limit_bytes,
    ));
    let artifact_client = ArtifactClient::new(
        config.coordinator_url.clone(),
        config.room_id.clone(),
        config.room_secret.clone(),
        config.cache_dir.clone(),
        config.cache_max_bytes,
    )?;

    // Track cancel channels keyed by (job_id, task_id)
    let cancel_map: CancelMap = Arc::new(Mutex::new(HashMap::new()));

    let mut reconnect_attempt: u32 = 0;

    loop {
        info!(
            coordinator = %config.coordinator_url,
            room_id = %config.room_id,
            worker_id = %config.worker_id,
            "Connecting to coordinator..."
        );

        let ws_result = tokio::select! {
            res = connect_authenticated_ws(
                &config.coordinator_url,
                &config.room_id,
                &config.room_secret,
                &config.worker_id,
            ) => res,
            _ = wait_for_shutdown(&mut shutdown_rx) => {
                info!("Shutdown signal received before connection; exiting cleanly");
                return Ok(());
            }
        };

        let ws_stream = match ws_result {
            Ok(stream) => {
                reconnect_attempt = 0;
                info!("Connected to coordinator WebSocket");
                stream
            }
            Err(err) => {
                let delay = compute_backoff(reconnect_attempt);
                reconnect_attempt = reconnect_attempt.saturating_add(1);
                warn!(error = %err, delay_ms = delay.as_millis() as u64, "Connection failed; backing off");
                tokio::select! {
                    _ = tokio::time::sleep(delay) => continue,
                    _ = wait_for_shutdown(&mut shutdown_rx) => {
                        info!("Shutdown signal received during backoff; exiting");
                        return Ok(());
                    }
                }
            }
        };

        let (mut ws_sink, mut ws_source) = ws_stream.split();
        let (out_tx, mut out_rx) = mpsc::unbounded_channel::<Vec<u8>>();

        // Send worker.register immediately
        let register_payload = WorkerRegisterPayload {
            room_id: config.room_id.clone(),
            capabilities: caps.clone(),
            daemon_version: env!("CARGO_PKG_VERSION").to_string(),
        };
        let reg_env = create_envelope("worker.register", &config.worker_id, &register_payload)?;
        let _ = out_tx.send(encode_envelope(&reg_env)?);

        // Writer task
        let writer_handle = tokio::spawn(async move {
            while let Some(frame) = out_rx.recv().await {
                if let Err(err) = ws_sink.send(Message::Binary(frame)).await {
                    warn!(error = %err, "WebSocket send error");
                    break;
                }
            }
        });

        // Heartbeat task (default every 5 seconds)
        let hb_tx = out_tx.clone();
        let hb_worker_id = config.worker_id.clone();
        let hb_room_id = config.room_id.clone();
        let hb_guard = Arc::clone(&resource_guard);
        let hb_interval_sec = config.heartbeat_interval_sec.max(1);
        let hb_gpu = config.gpu_enabled;
        let hb_handle = tokio::spawn(async move {
            let mut monitor = ResourceMonitor::new(hb_gpu);
            let mut ticker = tokio::time::interval(Duration::from_secs(hb_interval_sec));
            ticker.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
            loop {
                ticker.tick().await;
                let snap = monitor.sample();
                let active_ids = hb_guard.active_task_ids();
                let status = if active_ids.is_empty() {
                    "online".to_string()
                } else {
                    "busy".to_string()
                };
                let payload = WorkerHeartbeatPayload {
                    worker_id: hb_worker_id.clone(),
                    room_id: hb_room_id.clone(),
                    status,
                    cpu_utilization: snap.cpu_utilization,
                    memory_available: snap.memory_available,
                    memory_utilization: snap.memory_utilization,
                    gpu_utilizations: snap.gpu_utilizations,
                    active_task_ids: active_ids,
                };
                if let Ok(env) = create_envelope("worker.heartbeat", &hb_worker_id, &payload) {
                    if let Ok(bytes) = encode_envelope(&env) {
                        if hb_tx.send(bytes).is_err() {
                            break;
                        }
                    }
                }
            }
        });

        let mut should_exit = false;
        loop {
            tokio::select! {
                _ = wait_for_shutdown(&mut shutdown_rx) => {
                    info!("Shutdown signal received; terminating active tasks and exiting");
                    let map = cancel_map.lock().await;
                    for (_tid, (_jid, tx)) in map.iter() {
                        let _ = tx.send(true);
                    }
                    should_exit = true;
                    break;
                }
                maybe_msg = ws_source.next() => {
                    match maybe_msg {
                        Some(Ok(Message::Binary(bytes))) => {
                            match decode_envelope(&bytes) {
                                Ok(env) => {
                                    match env.msg_type.as_str() {
                                        "ack" => {
                                            info!(msg_id = %env.id, "Received coordinator ack");
                                        }
                                        "error" => {
                                            warn!(payload = %env.payload, "Received coordinator error");
                                        }
                                        "task.assign" => {
                                            match serde_json::from_value::<TaskAssignPayload>(env.payload) {
                                                Ok(assign) => {
                                                    spawn_task_execution(
                                                        assign,
                                                        config.clone(),
                                                        Arc::clone(&executors),
                                                        Arc::clone(&resource_guard),
                                                        artifact_client.clone(),
                                                        out_tx.clone(),
                                                        Arc::clone(&cancel_map),
                                                    );
                                                }
                                                Err(err) => {
                                                    error!(error = %err, "Failed to parse task.assign payload");
                                                }
                                            }
                                        }
                                        "job.cancel" => {
                                            if let Ok(cancel) = serde_json::from_value::<JobCancelPayload>(env.payload) {
                                                info!(job_id = %cancel.job_id, task_id = ?cancel.task_id, "Received job.cancel");
                                                let map = cancel_map.lock().await;
                                                for (tid, (jid, tx)) in map.iter() {
                                                    let match_job = jid == &cancel.job_id;
                                                    let match_task = cancel.task_id.as_ref().map(|t| t == tid).unwrap_or(true);
                                                    if match_job && match_task {
                                                        let _ = tx.send(true);
                                                    }
                                                }
                                            }
                                        }
                                        other => {
                                            warn!(msg_type = other, "Unhandled message type from coordinator");
                                        }
                                    }
                                }
                                Err(err) => {
                                    warn!(error = %err, "Failed to decode incoming envelope");
                                }
                            }
                        }
                        Some(Ok(Message::Ping(_))) | Some(Ok(Message::Pong(_))) => {}
                        Some(Ok(Message::Close(frame))) => {
                            warn!(frame = ?frame, "Coordinator closed WebSocket connection");
                            break;
                        }
                        Some(Err(err)) => {
                            warn!(error = %err, "WebSocket read error");
                            break;
                        }
                        None => {
                            warn!("WebSocket stream ended");
                            break;
                        }
                        _ => {}
                    }
                }
            }
        }

        hb_handle.abort();
        drop(out_tx);
        let _ = writer_handle.await;

        if should_exit {
            return Ok(());
        }

        let delay = compute_backoff(reconnect_attempt);
        reconnect_attempt = reconnect_attempt.saturating_add(1);
        warn!(delay_ms = delay.as_millis() as u64, "Disconnected; scheduling reconnect");
        tokio::select! {
            _ = tokio::time::sleep(delay) => {}
            _ = wait_for_shutdown(&mut shutdown_rx) => {
                info!("Shutdown signal received during reconnect wait; exiting");
                return Ok(());
            }
        }
    }
}

fn spawn_task_execution(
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

        // 1. Verify signed task manifest before touching any artifacts or spawning processes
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

        // 2. Local resource guard reservation
        if !resource_guard.try_reserve(&task_id, manifest.resources.cpu, manifest.resources.memory_bytes) {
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

        // Send task.started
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

        // Create isolated per-task directory
        let task_dir = config
            .work_dir
            .join("tasks")
            .join(format!("{}-attempt-{}", task_id, attempt));
        let input_dir = task_dir.join("inputs");
        let output_dir = task_dir.join("outputs");
        let output_path = output_dir.join(&manifest.output_filename);

        let setup_res = fs::create_dir_all(&input_dir).and_then(|_| fs::create_dir_all(&output_dir));
        if let Err(err) = setup_res {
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

        // 3. Download all input artifacts (with content-addressed cache + SHA-256 verification)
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

        // 4. Stream logs back to coordinator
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

        // 5. Execute task via pluggable ExecutorRegistry
        let ctx = TaskRunContext {
            work_dir: task_dir.clone(),
            input_dir: input_dir.clone(),
            output_path: output_path.clone(),
            memory_limit_bytes: config.memory_limit_bytes,
            log_tx,
            cancel_rx,
        };

        let exec_res = executors.execute(&manifest, ctx).await;
        let _ = log_forwarder.await;

        match exec_res {
            Ok(exec_out) => {
                // 6. Upload output artifact if created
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
    task_dir: &std::path::Path,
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
