use sharedots_daemon::supervisor::{SharedotsWorkerSupervisor, WorkerMetrics};
use sharedots_daemon::worker::{load_or_create_worker_id, WorkerConfig};
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;

#[derive(Clone, Debug)]
pub struct ConfiguredLimits {
    pub cpu_limit: Option<f64>,
    pub memory_limit_mb: Option<u64>,
    pub gpu: bool,
}

pub struct DesktopSupervisorState {
    pub supervisor: Arc<SharedotsWorkerSupervisor>,
    pub state_dir: PathBuf,
    pub work_dir: PathBuf,
    pub limits: Arc<Mutex<ConfiguredLimits>>,
}

impl DesktopSupervisorState {
    pub fn new() -> Self {
        let home = std::env::var("USERPROFILE")
            .or_else(|_| std::env::var("HOME"))
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));
        let base = home.join(".sharedots");
        let state_dir = base.join("state");
        let work_dir = base.join("work");

        Self {
            supervisor: Arc::new(SharedotsWorkerSupervisor::new()),
            state_dir,
            work_dir,
            limits: Arc::new(Mutex::new(ConfiguredLimits {
                cpu_limit: Some(50.0),
                memory_limit_mb: Some(4096),
                gpu: false,
            })),
        }
    }

    pub async fn set_limits(
        &self,
        cpu_limit: Option<f64>,
        memory_limit_mb: Option<u64>,
        gpu: bool,
    ) {
        let mut guard = self.limits.lock().await;
        guard.cpu_limit = cpu_limit;
        guard.memory_limit_mb = memory_limit_mb;
        guard.gpu = gpu;
    }

    pub async fn join(
        &self,
        coordinator: String,
        room_id: String,
        token: String,
    ) -> anyhow::Result<()> {
        if self.supervisor.is_running() {
            self.supervisor.stop().await?;
        }

        std::fs::create_dir_all(&self.state_dir)?;
        std::fs::create_dir_all(&self.work_dir)?;
        let worker_id = load_or_create_worker_id(&self.state_dir, None)?;
        let cache_dir = self.work_dir.join("cache");
        let limits = self.limits.lock().await.clone();

        let config = WorkerConfig {
            worker_id,
            coordinator_url: coordinator,
            room_id,
            room_secret: token,
            state_dir: self.state_dir.clone(),
            work_dir: self.work_dir.clone(),
            cache_dir,
            cpu_limit_percent: limits.cpu_limit,
            memory_limit_bytes: limits.memory_limit_mb.map(|mb| mb * 1024 * 1024),
            cache_max_bytes: 2048 * 1024 * 1024,
            gpu_enabled: limits.gpu,
            heartbeat_interval_sec: 5,
        };

        self.supervisor.start(config).await
    }

    pub async fn disconnect(&self) -> anyhow::Result<()> {
        if self.supervisor.is_running() {
            self.supervisor.stop().await?;
        }
        Ok(())
    }

    pub async fn get_metrics(&self) -> WorkerMetrics {
        self.supervisor.get_metrics().await
    }

    pub fn toggle_pause(&self, paused: bool) {
        self.supervisor.toggle_pause(paused);
    }
}
