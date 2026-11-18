use anyhow::{Context, Result};
use std::fs;
use std::path::{Path, PathBuf};
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct WorkerConfig {
    pub worker_id: String,
    pub coordinator_url: String,
    pub room_id: String,
    pub room_secret: String,
    pub state_dir: PathBuf,
    pub work_dir: PathBuf,
    pub cache_dir: PathBuf,
    pub cpu_limit_percent: Option<f64>,
    pub memory_limit_bytes: Option<u64>,
    pub cache_max_bytes: u64,
    pub gpu_enabled: bool,
    pub heartbeat_interval_sec: u64,
}

/// Load or generate and persist a stable worker ID inside `<state_dir>/worker_id`.
pub fn load_or_create_worker_id(state_dir: &Path, explicit_id: Option<String>) -> Result<String> {
    fs::create_dir_all(state_dir)
        .with_context(|| format!("failed to create state dir {}", state_dir.display()))?;

    let id_file = state_dir.join("worker_id");
    if let Some(id) = explicit_id {
        let trimmed = id.trim().to_string();
        if !trimmed.is_empty() {
            fs::write(&id_file, &trimmed)?;
            return Ok(trimmed);
        }
    }

    if id_file.exists() {
        let existing = fs::read_to_string(&id_file)?.trim().to_string();
        if !existing.is_empty() {
            return Ok(existing);
        }
    }

    let generated = format!("worker-{}", Uuid::new_v4());
    fs::write(&id_file, &generated)?;
    Ok(generated)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn persists_stable_worker_id() {
        let tmp = std::env::temp_dir().join(format!("sharedots-wid-test-{}", Uuid::new_v4()));
        let id1 = load_or_create_worker_id(&tmp, None).unwrap();
        let id2 = load_or_create_worker_id(&tmp, None).unwrap();
        assert_eq!(id1, id2);
        assert!(id1.starts_with("worker-"));
        let _ = fs::remove_dir_all(&tmp);
    }
}
