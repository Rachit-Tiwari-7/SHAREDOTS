mod lifecycle;
mod task_runner;

use crate::executor::ExecutorRegistry;
use crate::hardware::discover_capabilities;
use crate::monitoring::ResourceMonitor;
use crate::networking::artifacts::ArtifactClient;
use crate::networking::{compute_backoff, connect_authenticated_ws};
use crate::protocol::{
    create_envelope, decode_envelope, encode_envelope, JobCancelPayload, TaskAssignPayload,
    WorkerHeartbeatPayload, WorkerLimits, WorkerRegisterPayload,
};
use crate::scheduler::LocalResourceGuard;
use crate::worker::WorkerConfig;
use anyhow::Result;
use futures_util::{SinkExt, StreamExt};
use lifecycle::wait_for_shutdown;
use std::collections::HashMap;
use std::fs;
use std::sync::Arc;
use std::time::Duration;
use task_runner::{spawn_task_execution, CancelMap};
use tokio::sync::{mpsc, watch, Mutex};
use tokio_tungstenite::tungstenite::Message;
use tracing::{error, info, warn};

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

    if config.coordinator_url.starts_with("http://") || config.coordinator_url.starts_with("ws://")
    {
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
    let (mut caps, discovery) =
        discover_capabilities(&config.worker_id, limits.clone(), "online", probe_wasm);
    let hb_monitor = Arc::new(std::sync::Mutex::new(ResourceMonitor::with_context(
        config.gpu_enabled,
        config.coordinator_url.clone(),
        config.work_dir.display().to_string(),
    )));
    if let Ok(initial_snap) = tokio::task::spawn_blocking({
        let m = Arc::clone(&hb_monitor);
        move || m.lock().map(|mut guard| guard.sample_with_tasks(0)).ok()
    })
    .await
    {
        if let Some(snap) = initial_snap {
            caps.system_telemetry = Some(snap.system_telemetry);
        }
    }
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

        let register_payload = WorkerRegisterPayload {
            room_id: config.room_id.clone(),
            capabilities: caps.clone(),
            daemon_version: env!("CARGO_PKG_VERSION").to_string(),
        };
        let reg_env = create_envelope("worker.register", &config.worker_id, &register_payload)?;
        let _ = out_tx.send(encode_envelope(&reg_env)?);

        let writer_handle = tokio::spawn(async move {
            while let Some(frame) = out_rx.recv().await {
                if let Err(err) = ws_sink.send(Message::Binary(frame)).await {
                    warn!(error = %err, "WebSocket send error");
                    break;
                }
            }
        });

        let hb_tx = out_tx.clone();
        let hb_worker_id = config.worker_id.clone();
        let hb_room_id = config.room_id.clone();
        let hb_guard = Arc::clone(&resource_guard);
        let hb_interval_sec = config.heartbeat_interval_sec.max(1);
        let hb_monitor_loop = Arc::clone(&hb_monitor);
        let hb_handle = tokio::spawn(async move {
            let mut ticker = tokio::time::interval(Duration::from_secs(hb_interval_sec));
            ticker.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
            loop {
                ticker.tick().await;
                let active_ids = hb_guard.active_task_ids();
                let active_count = active_ids.len();
                let monitor_ref = Arc::clone(&hb_monitor_loop);
                let Ok(Some(snap)) = tokio::task::spawn_blocking(move || {
                    monitor_ref
                        .lock()
                        .map(|mut guard| guard.sample_with_tasks(active_count))
                        .ok()
                })
                .await
                else {
                    continue;
                };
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
                    system_telemetry: Some(snap.system_telemetry),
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
