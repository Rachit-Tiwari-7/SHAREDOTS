mod daemon;
mod executor;
mod hardware;
mod monitoring;
mod networking;
mod protocol;
mod scheduler;
mod worker;

use anyhow::Result;
use clap::Parser;
use std::path::PathBuf;
use tracing_subscriber::EnvFilter;
use worker::{load_or_create_worker_id, WorkerConfig};

#[derive(Parser, Debug)]
#[command(name = "sharedots-daemon", version, about = "Sharedots background compute worker daemon")]
struct Cli {
    /// Coordinator base URL (e.g. http://localhost:4000 or https://coord.example.com)
    #[arg(long, env = "SHAREDOTS_COORDINATOR", default_value = "http://localhost:4000")]
    coordinator: String,

    /// Room ID to join
    #[arg(long, env = "SHAREDOTS_ROOM_ID")]
    room_id: String,

    /// Room secret / authentication token
    #[arg(long, env = "SHAREDOTS_TOKEN")]
    token: String,

    /// Directory for persistent worker state (stable worker ID)
    #[arg(long, env = "SHAREDOTS_STATE_DIR", default_value = ".sharedots/state")]
    state_dir: PathBuf,

    /// Directory for ephemeral per-task workspaces and artifact cache
    #[arg(long, env = "SHAREDOTS_WORK_DIR", default_value = ".sharedots/work")]
    work_dir: PathBuf,

    /// Maximum percentage of host CPU cores to contribute (1-100)
    #[arg(long, env = "SHAREDOTS_CPU_LIMIT")]
    cpu_limit: Option<f64>,

    /// Maximum host memory to contribute in MiB
    #[arg(long, env = "SHAREDOTS_MEMORY_LIMIT")]
    memory_limit: Option<u64>,

    /// Maximum local content-addressed artifact cache size in MiB (LRU eviction)
    #[arg(long, env = "SHAREDOTS_CACHE_MAX_MB", default_value_t = 2048)]
    cache_max_mb: u64,

    /// Explicitly opt-in to contributing GPU resources
    #[arg(long, env = "SHAREDOTS_GPU", default_value_t = false)]
    gpu: bool,

    /// Heartbeat interval in seconds
    #[arg(long, env = "SHAREDOTS_HEARTBEAT_SEC", default_value_t = 5)]
    heartbeat_interval_sec: u64,

    /// Optional explicit worker ID override
    #[arg(long, env = "SHAREDOTS_WORKER_ID")]
    worker_id: Option<String>,
}

fn normalize_path(path: PathBuf) -> PathBuf {
    let abs = if path.is_absolute() {
        path
    } else {
        std::env::current_dir()
            .map(|cwd| cwd.join(&path))
            .unwrap_or(path)
    };
    let canonical = std::fs::canonicalize(&abs).unwrap_or(abs);
    let s = canonical.to_string_lossy();
    if let Some(stripped) = s.strip_prefix(r"\\?\") {
        PathBuf::from(stripped)
    } else {
        canonical
    }
}

#[tokio::main]
async fn main() -> Result<()> {
    let filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info"));
    tracing_subscriber::fmt()
        .with_env_filter(filter)
        .with_target(false)
        .init();

    let cli = Cli::parse();
    let work_dir = normalize_path(cli.work_dir);
    let state_dir = normalize_path(cli.state_dir);
    let worker_id = load_or_create_worker_id(&state_dir, cli.worker_id)?;
    let cache_dir = work_dir.join("cache");

    let config = WorkerConfig {
        worker_id,
        coordinator_url: cli.coordinator,
        room_id: cli.room_id,
        room_secret: cli.token,
        state_dir,
        work_dir,
        cache_dir,
        cpu_limit_percent: cli.cpu_limit,
        memory_limit_bytes: cli.memory_limit.map(|mb| mb * 1024 * 1024),
        cache_max_bytes: cli.cache_max_mb.max(64) * 1024 * 1024,
        gpu_enabled: cli.gpu,
        heartbeat_interval_sec: cli.heartbeat_interval_sec,
    };

    daemon::run_daemon(config).await
}
