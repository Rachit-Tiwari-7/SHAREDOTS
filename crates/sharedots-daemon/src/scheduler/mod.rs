use std::collections::HashMap;
use std::sync::Mutex;

#[derive(Debug, Clone)]
pub struct LocalReservation {
    pub cpu: f64,
    pub memory_bytes: u64,
}

pub struct LocalResourceGuard {
    max_cpu: f64,
    max_memory_bytes: u64,
    active: Mutex<HashMap<String, LocalReservation>>,
}

impl LocalResourceGuard {
    pub fn new(total_cores: u32, total_memory_bytes: u64, cpu_limit_percent: Option<f64>, memory_limit_bytes: Option<u64>) -> Self {
        let max_cpu = match cpu_limit_percent {
            Some(pct) => ((total_cores as f64) * (pct.clamp(1.0, 100.0) / 100.0)).max(1.0),
            None => total_cores as f64,
        };
        let max_memory_bytes = match memory_limit_bytes {
            Some(limit) => limit.min(total_memory_bytes),
            None => total_memory_bytes,
        };
        Self {
            max_cpu,
            max_memory_bytes,
            active: Mutex::new(HashMap::new()),
        }
    }

    pub fn try_reserve(&self, task_id: &str, cpu: f64, memory_bytes: u64) -> bool {
        let mut guard = self.active.lock().unwrap();
        let used_cpu: f64 = guard.values().map(|r| r.cpu).sum();
        let used_mem: u64 = guard.values().map(|r| r.memory_bytes).sum();
        if used_cpu + cpu > self.max_cpu + 1e-6 || used_mem.saturating_add(memory_bytes) > self.max_memory_bytes {
            return false;
        }
        guard.insert(
            task_id.to_string(),
            LocalReservation {
                cpu,
                memory_bytes,
            },
        );
        true
    }

    pub fn release(&self, task_id: &str) {
        let mut guard = self.active.lock().unwrap();
        guard.remove(task_id);
    }

    pub fn active_task_ids(&self) -> Vec<String> {
        let guard = self.active.lock().unwrap();
        guard.keys().cloned().collect()
    }
}
