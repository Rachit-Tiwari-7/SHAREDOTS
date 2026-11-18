use anyhow::{bail, Context, Result};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Deserializer, Serialize};
use sha2::Sha256;
use std::collections::BTreeMap;
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

pub const PROTOCOL_VERSION: u32 = 1;
pub const MAX_CONTROL_FRAME_BYTES: usize = 256 * 1024;

type HmacSha256 = Hmac<Sha256>;

/// Deserialize a u64 from either an integer or a whole-number float64 (which JS `msgpackr` emits
/// for JS numbers exceeding 32 bits, such as timestamps and byte sizes > 4 GiB).
fn de_u64<'de, D>(deserializer: D) -> std::result::Result<u64, D::Error>
where
    D: Deserializer<'de>,
{
    struct U64Visitor;
    impl<'de> serde::de::Visitor<'de> for U64Visitor {
        type Value = u64;
        fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
            f.write_str("a non-negative integer or whole float64")
        }
        fn visit_u64<E: serde::de::Error>(self, v: u64) -> std::result::Result<u64, E> {
            Ok(v)
        }
        fn visit_i64<E: serde::de::Error>(self, v: i64) -> std::result::Result<u64, E> {
            if v < 0 {
                return Err(E::custom(format!("negative integer {} for u64", v)));
            }
            Ok(v as u64)
        }
        fn visit_f64<E: serde::de::Error>(self, v: f64) -> std::result::Result<u64, E> {
            if !v.is_finite() || v < 0.0 || v.fract() != 0.0 {
                return Err(E::custom(format!("invalid float {} for u64", v)));
            }
            Ok(v as u64)
        }
    }
    deserializer.deserialize_any(U64Visitor)
}

fn de_opt_u64<'de, D>(deserializer: D) -> std::result::Result<Option<u64>, D::Error>
where
    D: Deserializer<'de>,
{
    let val: Option<serde_json::Value> = Option::deserialize(deserializer)?;
    match val {
        None | Some(serde_json::Value::Null) => Ok(None),
        Some(serde_json::Value::Number(n)) => {
            if let Some(u) = n.as_u64() {
                Ok(Some(u))
            } else if let Some(f) = n.as_f64() {
                if f.is_finite() && f >= 0.0 && f.fract() == 0.0 {
                    Ok(Some(f as u64))
                } else {
                    Err(serde::de::Error::custom(format!("invalid float {} for Option<u64>", f)))
                }
            } else {
                Err(serde::de::Error::custom("invalid number for Option<u64>"))
            }
        }
        Some(other) => Err(serde::de::Error::custom(format!(
            "unexpected value {} for Option<u64>",
            other
        ))),
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MessageEnvelope {
    pub v: u32,
    pub id: String,
    #[serde(deserialize_with = "de_u64")]
    pub ts: u64,
    pub from: String,
    #[serde(rename = "type")]
    pub msg_type: String,
    pub payload: serde_json::Value,
}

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

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

pub fn now_sec() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

pub fn create_envelope<T: Serialize>(
    msg_type: &str,
    from: &str,
    payload: &T,
) -> Result<MessageEnvelope> {
    Ok(MessageEnvelope {
        v: PROTOCOL_VERSION,
        id: Uuid::new_v4().to_string(),
        ts: now_ms(),
        from: from.to_string(),
        msg_type: msg_type.to_string(),
        payload: serde_json::to_value(payload)?,
    })
}

pub fn encode_envelope(envelope: &MessageEnvelope) -> Result<Vec<u8>> {
    let bytes = rmp_serde::to_vec_named(envelope).context("failed to encode MessagePack envelope")?;
    if bytes.len() > MAX_CONTROL_FRAME_BYTES {
        bail!(
            "FRAME_TOO_LARGE: control frame {} bytes exceeds {} byte limit",
            bytes.len(),
            MAX_CONTROL_FRAME_BYTES
        );
    }
    Ok(bytes)
}

pub fn decode_envelope(bytes: &[u8]) -> Result<MessageEnvelope> {
    if bytes.len() > MAX_CONTROL_FRAME_BYTES {
        bail!(
            "FRAME_TOO_LARGE: incoming control frame {} bytes exceeds {} byte limit",
            bytes.len(),
            MAX_CONTROL_FRAME_BYTES
        );
    }
    let env: MessageEnvelope =
        rmp_serde::from_slice(bytes).context("failed to decode MessagePack envelope")?;
    if env.v != PROTOCOL_VERSION {
        bail!(
            "UNSUPPORTED_PROTOCOL_VERSION: received v={}, expected v={}",
            env.v,
            PROTOCOL_VERSION
        );
    }
    Ok(env)
}

pub fn compute_request_signature(
    room_secret: &str,
    method: &str,
    path: &str,
    timestamp_sec: u64,
    room_id: &str,
) -> String {
    let canonical = format!(
        "{}\n{}\n{}\n{}",
        method.to_uppercase(),
        path,
        timestamp_sec,
        room_id
    );
    let mut mac =
        HmacSha256::new_from_slice(room_secret.as_bytes()).expect("HMAC can take key of any size");
    mac.update(canonical.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

pub fn canonical_manifest_string(manifest: &TaskManifest) -> String {
    let mut inputs = manifest.inputs.clone();
    inputs.sort_by(|a, b| {
        format!("{}:{}", a.artifact_id, a.filename)
            .cmp(&format!("{}:{}", b.artifact_id, b.filename))
    });
    let inputs_str = inputs
        .iter()
        .map(|i| {
            format!(
                "{}:{}:{}:{}",
                i.artifact_id,
                i.filename,
                i.sha256.to_lowercase(),
                i.size_bytes
            )
        })
        .collect::<Vec<_>>()
        .join(",");

    let env_str = manifest
        .env
        .iter()
        .map(|(k, v)| format!("{}={}", k, v))
        .collect::<Vec<_>>()
        .join(",");

    [
        "sharedots-task-manifest-v1".to_string(),
        format!("jobId={}", manifest.job_id),
        format!("taskId={}", manifest.task_id),
        format!("roomId={}", manifest.room_id),
        format!("attempt={}", manifest.attempt),
        format!("runtime={}", manifest.runtime),
        format!("entrypoint={}", manifest.entrypoint),
        format!("args={}", manifest.args.join("\u{001f}")),
        format!("env={}", env_str),
        format!("inputs={}", inputs_str),
        format!("outputFilename={}", manifest.output_filename),
        format!("timeoutSec={}", manifest.timeout_sec),
    ]
    .join("\n")
}

#[allow(dead_code)]
pub fn sign_task_manifest(room_secret: &str, manifest: &TaskManifest) -> String {
    let canonical = canonical_manifest_string(manifest);
    let mut mac =
        HmacSha256::new_from_slice(room_secret.as_bytes()).expect("HMAC can take key of any size");
    mac.update(canonical.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

pub fn verify_task_manifest(room_secret: &str, manifest: &TaskManifest, sig_hex: &str) -> bool {
    let Ok(sig_bytes) = hex::decode(sig_hex.trim()) else {
        return false;
    };
    let canonical = canonical_manifest_string(manifest);
    let mut mac =
        HmacSha256::new_from_slice(room_secret.as_bytes()).expect("HMAC can take key of any size");
    mac.update(canonical.as_bytes());
    mac.verify_slice(&sig_bytes).is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn fixtures_dir() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("..")
            .join("packages")
            .join("protocol")
            .join("fixtures")
    }

    #[test]
    fn roundtrip_golden_msgpack_fixtures_from_typescript() {
        let dir = fixtures_dir();
        let names = [
            "envelope-register",
            "envelope-heartbeat",
            "envelope-task-assign",
            "envelope-task-completed",
            "envelope-ack",
            "envelope-error",
        ];

        for name in names {
            let msgpack_path = dir.join(format!("{}.msgpack", name));
            assert!(
                msgpack_path.exists(),
                "missing golden fixture: {:?}",
                msgpack_path
            );
            let bytes = std::fs::read(&msgpack_path).unwrap();
            let env = decode_envelope(&bytes).expect("decode golden msgpack");
            assert_eq!(env.v, PROTOCOL_VERSION);

            // Verify strongly-typed payload deserialization matches TS schema
            match env.msg_type.as_str() {
                "worker.register" => {
                    let p: WorkerRegisterPayload =
                        serde_json::from_value(env.payload.clone()).unwrap();
                    assert_eq!(p.room_id, "room-golden-01");
                    assert_eq!(p.capabilities.cpu.cores, 16);
                }
                "worker.heartbeat" => {
                    let p: WorkerHeartbeatPayload =
                        serde_json::from_value(env.payload.clone()).unwrap();
                    assert_eq!(p.worker_id, "worker-golden-01");
                    assert_eq!(p.active_task_ids, vec!["task-001".to_string()]);
                }
                "task.assign" => {
                    let p: TaskAssignPayload = serde_json::from_value(env.payload.clone()).unwrap();
                    assert_eq!(p.manifest.job_id, "job-golden-01");
                    assert_eq!(p.manifest.inputs.len(), 2);
                }
                "task.completed" => {
                    let p: TaskCompletedPayload =
                        serde_json::from_value(env.payload.clone()).unwrap();
                    assert_eq!(p.exit_code, 0);
                    assert!(p.output.is_some());
                }
                "ack" => {
                    let p: AckPayload = serde_json::from_value(env.payload.clone()).unwrap();
                    assert!(p.ok);
                }
                "error" => {
                    let p: ErrorPayload = serde_json::from_value(env.payload.clone()).unwrap();
                    assert_eq!(p.code, "NOT_IMPLEMENTED");
                }
                other => panic!("unexpected fixture type: {}", other),
            }

            // Re-encode with rmp_serde::to_vec_named and decode back
            let reencoded = encode_envelope(&env).unwrap();
            let decoded_again = decode_envelope(&reencoded).unwrap();
            assert_eq!(env, decoded_again);
        }
    }

    #[test]
    fn matches_typescript_hmac_crypto_vectors() {
        let vectors_path = fixtures_dir().join("crypto-vectors.json");
        let raw = std::fs::read_to_string(&vectors_path).expect("read crypto-vectors.json");
        let v: serde_json::Value = serde_json::from_str(&raw).unwrap();

        let secret = v["secret"].as_str().unwrap();
        let req = &v["requestAuth"];
        let computed = compute_request_signature(
            secret,
            req["method"].as_str().unwrap(),
            req["path"].as_str().unwrap(),
            req["timestampSec"].as_u64().unwrap(),
            req["roomId"].as_str().unwrap(),
        );
        assert_eq!(computed, req["signature"].as_str().unwrap());

        let manifest: TaskManifest =
            serde_json::from_value(v["manifestAuth"]["manifest"].clone()).unwrap();
        let expected_sig = v["manifestAuth"]["signature"].as_str().unwrap();
        assert_eq!(sign_task_manifest(secret, &manifest), expected_sig);
        assert!(verify_task_manifest(secret, &manifest, expected_sig));
        assert!(!verify_task_manifest("wrong-secret", &manifest, expected_sig));
    }

    #[test]
    fn enforces_256kb_frame_limit() {
        let oversized = vec![0u8; MAX_CONTROL_FRAME_BYTES + 1];
        let err = decode_envelope(&oversized).unwrap_err();
        assert!(err.to_string().contains("FRAME_TOO_LARGE"));
    }
}
