use crate::daemon::run_daemon_with_shutdown;
use crate::worker::WorkerConfig;
use anyhow::{bail, Result};
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use sysinfo::System;
use tokio::sync::{broadcast, watch, Mutex};
use tracing::{error, info};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WorkerMetrics {
    pub is_running: bool,
    pub is_paused: bool,
    pub worker_id: Option<String>,
    pub coordinator_url: Option<String>,
    pub room_id: Option<String>,
    pub cpu_usage: f32,
    pub memory_used_bytes: u64,
    pub memory_total_bytes: u64,
}

#[derive(Clone)]
pub struct SharedotsWorkerSupervisor {
    shutdown_tx: Arc<Mutex<Option<watch::Sender<bool>>>>,
    is_running: Arc<AtomicBool>,
    is_paused: Arc<AtomicBool>,
    active_config: Arc<Mutex<Option<WorkerConfig>>>,
    system: Arc<Mutex<System>>,
    metrics_tx: broadcast::Sender<WorkerMetrics>,
}

impl Default for SharedotsWorkerSupervisor {
    fn default() -> Self {
        Self::new()
    }
}

impl SharedotsWorkerSupervisor {
    pub fn new() -> Self {
        let (metrics_tx, _) = broadcast::channel(32);
        let mut sys = System::new();
        sys.refresh_cpu_all();
        sys.refresh_memory();
        Self {
            shutdown_tx: Arc::new(Mutex::new(None)),
            is_running: Arc::new(AtomicBool::new(false)),
            is_paused: Arc::new(AtomicBool::new(false)),
            active_config: Arc::new(Mutex::new(None)),
            system: Arc::new(Mutex::new(sys)),
            metrics_tx,
        }
    }

    pub fn is_running(&self) -> bool {
        self.is_running.load(Ordering::SeqCst)
    }

    pub fn is_paused(&self) -> bool {
        self.is_paused.load(Ordering::SeqCst)
    }

    pub fn toggle_pause(&self, paused: bool) {
        self.is_paused.store(paused, Ordering::SeqCst);
    }

    pub fn subscribe_metrics(&self) -> broadcast::Receiver<WorkerMetrics> {
        self.metrics_tx.subscribe()
    }

    pub async fn get_metrics(&self) -> WorkerMetrics {
        let (cpu_usage, memory_used_bytes, memory_total_bytes) = {
            let mut sys = self.system.lock().await;
            sys.refresh_cpu_all();
            sys.refresh_memory();
            (sys.global_cpu_usage(), sys.used_memory(), sys.total_memory())
        };

        let cfg = self.active_config.lock().await;
        let worker_id = cfg.as_ref().map(|c| c.worker_id.clone());
        let coordinator_url = cfg.as_ref().map(|c| c.coordinator_url.clone());
        let room_id = cfg.as_ref().map(|c| c.room_id.clone());

        WorkerMetrics {
            is_running: self.is_running(),
            is_paused: self.is_paused(),
            worker_id,
            coordinator_url,
            room_id,
            cpu_usage,
            memory_used_bytes,
            memory_total_bytes,
        }
    }

    pub async fn start(&self, config: WorkerConfig) -> Result<()> {
        if self.is_running() {
            bail!("Worker daemon is already running");
        }

        let (tx, rx) = watch::channel(false);
        {
            let mut guard = self.shutdown_tx.lock().await;
            *guard = Some(tx);
        }
        {
            let mut cfg_guard = self.active_config.lock().await;
            *cfg_guard = Some(config.clone());
        }

        self.is_running.store(true, Ordering::SeqCst);

        let running_flag = Arc::clone(&self.is_running);
        let active_cfg_clone = Arc::clone(&self.active_config);

        tokio::spawn(async move {
            info!(worker_id = %config.worker_id, "In-process Sharedots supervisor starting worker loop");
            if let Err(err) = run_daemon_with_shutdown(config, Some(rx)).await {
                error!(error = %err, "Worker supervisor execution exited with error");
            }
            running_flag.store(false, Ordering::SeqCst);
            let mut cfg_guard = active_cfg_clone.lock().await;
            *cfg_guard = None;
            info!("Worker supervisor daemon loop finished");
        });

        Ok(())
    }

    pub async fn stop(&self) -> Result<()> {
        let mut guard = self.shutdown_tx.lock().await;
        if let Some(tx) = guard.take() {
            let _ = tx.send(true);
        }
        self.is_running.store(false, Ordering::SeqCst);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn supervisor_initial_state_and_metrics() {
        let supervisor = SharedotsWorkerSupervisor::new();
        assert!(!supervisor.is_running());
        assert!(!supervisor.is_paused());

        supervisor.toggle_pause(true);
        assert!(supervisor.is_paused());
        supervisor.toggle_pause(false);
        assert!(!supervisor.is_paused());

        let metrics = supervisor.get_metrics().await;
        assert!(!metrics.is_running);
        assert!(!metrics.is_paused);
        assert!(metrics.memory_total_bytes > 0);
    }
}
