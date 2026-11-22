use sharedots_daemon::supervisor::{SharedotsWorkerSupervisor, WorkerMetrics};
use sharedots_daemon::worker::{load_or_create_worker_id, WorkerConfig};
use std::path::PathBuf;
use std::sync::Arc;

pub struct DesktopSupervisorState {
    pub supervisor: Arc<SharedotsWorkerSupervisor>,
    pub state_dir: PathBuf,
    pub work_dir: PathBuf,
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
        }
    }

    pub async fn join(
        &self,
        coordinator: String,
        room_id: String,
        token: String,
        cpu_limit: Option<f64>,
        memory_limit_mb: Option<u64>,
        gpu: bool,
    ) -> anyhow::Result<()> {
        if self.supervisor.is_running() {
            self.supervisor.stop().await?;
        }

        std::fs::create_dir_all(&self.state_dir)?;
        std::fs::create_dir_all(&self.work_dir)?;
        let worker_id = load_or_create_worker_id(&self.state_dir, None)?;
        let cache_dir = self.work_dir.join("cache");

        let config = WorkerConfig {
            worker_id,
            coordinator_url: coordinator,
            room_id,
            room_secret: token,
            state_dir: self.state_dir.clone(),
            work_dir: self.work_dir.clone(),
            cache_dir,
            cpu_limit_percent: cpu_limit,
            memory_limit_bytes: memory_limit_mb.map(|mb| mb * 1024 * 1024),
            cache_max_bytes: 2048 * 1024 * 1024,
            gpu_enabled: gpu,
            heartbeat_interval_sec: 5,
        };

        self.supervisor.start(config).await
    }

    pub async fn get_metrics(&self) -> WorkerMetrics {
        self.supervisor.get_metrics().await
    }

    pub fn toggle_pause(&self, paused: bool) {
        self.supervisor.toggle_pause(paused);
    }
}
