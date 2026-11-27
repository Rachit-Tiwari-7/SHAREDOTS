use super::serde_helpers::{de_opt_u64, de_u64};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct GpuInfo {
    pub vendor: String,
    pub model: String,
    #[serde(deserialize_with = "de_u64")]
    pub memory_total: u64,
    #[serde(deserialize_with = "de_u64")]
    pub memory_available: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub utilization: Option<f64>,
    pub supported_backends: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WorkerLimits {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cpu_limit_percent: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none", deserialize_with = "de_opt_u64")]
    pub memory_limit_bytes: Option<u64>,
    #[serde(default)]
    pub gpu_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CpuInfo {
    pub model: String,
    pub cores: u32,
    pub utilization: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MemoryInfo {
    #[serde(deserialize_with = "de_u64")]
    pub total: u64,
    #[serde(deserialize_with = "de_u64")]
    pub available: u64,
    pub utilization: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WorkerCapabilities {
    pub worker_id: String,
    pub hostname: String,
    pub operating_system: String,
    pub architecture: String,
    pub cpu: CpuInfo,
    pub memory: MemoryInfo,
    pub gpus: Vec<GpuInfo>,
    pub supported_runtimes: Vec<String>,
    pub status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub limits: Option<WorkerLimits>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WorkerRegisterPayload {
    pub room_id: String,
    pub capabilities: WorkerCapabilities,
    pub daemon_version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WorkerHeartbeatPayload {
    pub worker_id: String,
    pub room_id: String,
    pub status: String,
    pub cpu_utilization: f64,
    #[serde(deserialize_with = "de_u64")]
    pub memory_available: u64,
    pub memory_utilization: f64,
    #[serde(default)]
    pub gpu_utilizations: Vec<f64>,
    #[serde(default)]
    pub active_task_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ArtifactRef {
    pub artifact_id: String,
    pub filename: String,
    pub sha256: String,
    #[serde(deserialize_with = "de_u64")]
    pub size_bytes: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub shared: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskResources {
    pub cpu: f64,
    #[serde(deserialize_with = "de_u64")]
    pub memory_bytes: u64,
    pub gpu: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskManifest {
    pub job_id: String,
    pub task_id: String,
    pub room_id: String,
    pub attempt: u32,
    pub runtime: String,
    pub entrypoint: String,
    #[serde(default)]
    pub args: Vec<String>,
    #[serde(default)]
    pub env: BTreeMap<String, String>,
    #[serde(default)]
    pub inputs: Vec<ArtifactRef>,
    pub output_filename: String,
    #[serde(deserialize_with = "de_u64")]
    pub timeout_sec: u64,
    pub resources: TaskResources,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub metadata: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskAssignPayload {
    pub manifest: TaskManifest,
    pub signature: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskStartedPayload {
    pub job_id: String,
    pub task_id: String,
    pub worker_id: String,
    pub attempt: u32,
    #[serde(deserialize_with = "de_u64")]
    pub started_at: u64,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskProgressPayload {
    pub job_id: String,
    pub task_id: String,
    pub worker_id: String,
    pub percent: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskCompletedPayload {
    pub job_id: String,
    pub task_id: String,
    pub worker_id: String,
    pub attempt: u32,
    #[serde(deserialize_with = "de_u64")]
    pub duration_ms: u64,
    #[serde(default, deserialize_with = "de_u64")]
    pub download_ms: u64,
    #[serde(default, deserialize_with = "de_u64")]
    pub compute_ms: u64,
    #[serde(default, deserialize_with = "de_u64")]
    pub upload_ms: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output: Option<ArtifactRef>,
    pub exit_code: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TaskFailedPayload {
    pub job_id: String,
    pub task_id: String,
    pub worker_id: String,
    pub attempt: u32,
    pub code: String,
    pub message: String,
    pub retryable: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct JobLogPayload {
    pub job_id: String,
    pub task_id: String,
    pub worker_id: String,
    pub stream: String,
    pub line: String,
    #[serde(deserialize_with = "de_u64")]
    pub ts: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct JobCancelPayload {
    pub job_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub task_id: Option<String>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AckPayload {
    pub ref_id: String,
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ErrorPayload {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ref_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub details: Option<serde_json::Value>,
}
