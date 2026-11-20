use crate::hardware::discover_all_gpus;
use sysinfo::System;

#[derive(Debug, Clone)]
pub struct ResourceSnapshot {
    pub cpu_utilization: f64,
    pub memory_available: u64,
    pub memory_utilization: f64,
    pub gpu_utilizations: Vec<f64>,
}

pub struct ResourceMonitor {
    sys: System,
    gpu_enabled: bool,
}

impl ResourceMonitor {
    pub fn new(gpu_enabled: bool) -> Self {
        let mut sys = System::new_all();
        sys.refresh_cpu_usage();
        sys.refresh_memory();
        Self { sys, gpu_enabled }
    }

    pub fn sample(&mut self) -> ResourceSnapshot {
        self.sys.refresh_cpu_usage();
        self.sys.refresh_memory();
        let cpu_util = (self.sys.global_cpu_usage() as f64).clamp(0.0, 100.0);
        let total = self.sys.total_memory().max(1);
        let avail = self.sys.available_memory().min(total);
        let mem_util = (((total - avail) as f64 / total as f64) * 100.0).clamp(0.0, 100.0);

        let gpu_utilizations = if self.gpu_enabled {
            discover_all_gpus(total, avail)
                .into_iter()
                .map(|g| g.utilization.unwrap_or(0.0))
                .collect()
        } else {
            Vec::new()
        };

        ResourceSnapshot {
            cpu_utilization: (cpu_util * 100.0).round() / 100.0,
            memory_available: avail,
            memory_utilization: (mem_util * 100.0).round() / 100.0,
            gpu_utilizations,
        }
    }
}
