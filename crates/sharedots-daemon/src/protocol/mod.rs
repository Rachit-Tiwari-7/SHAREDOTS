mod crypto;
mod envelope;
mod messages;
mod serde_helpers;

pub use crypto::{compute_request_signature, verify_task_manifest};
pub use envelope::{create_envelope, decode_envelope, encode_envelope, now_ms, now_sec};
#[allow(unused_imports)]
pub use messages::{
    AckPayload, ArtifactRef, CpuInfo, DiskTelemetry, ErrorPayload, GpuAdapterTelemetry, GpuInfo,
    HostProcessInfo, HostServiceInfo, JobCancelPayload, JobLogPayload, MemoryInfo,
    NetworkTelemetry, SystemTelemetry, TaskAssignPayload, TaskCompletedPayload, TaskFailedPayload,
    TaskManagerDetails, TaskManifest, TaskResources, TaskStartedPayload, WorkerCapabilities,
    WorkerHeartbeatPayload, WorkerLimits, WorkerRegisterPayload,
};

#[cfg(test)]
mod tests {
    use super::crypto::sign_task_manifest;
    use super::envelope::{MAX_CONTROL_FRAME_BYTES, PROTOCOL_VERSION};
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

    #[test]
    fn serializes_system_telemetry_in_camel_case() {
        let telemetry = SystemTelemetry {
            uptime_sec: Some(120),
            gpu_adapters: Some(vec![GpuAdapterTelemetry {
                name: "NVIDIA GeForce RTX 4060".to_string(),
                kind: "dedicated".to_string(),
                utilization_pct: Some(35.0),
                vram_used_mb: Some(1024.0),
                vram_total_mb: Some(8192.0),
                shared_used_mb: None,
                temperature_c: Some(59.0),
                driver_version: Some("560.94".to_string()),
            }]),
            ..Default::default()
        };
        let json = serde_json::to_value(&telemetry).unwrap();
        assert_eq!(json["uptimeSec"], 120);
        assert_eq!(json["gpuAdapters"][0]["kind"], "dedicated");
        assert_eq!(json["gpuAdapters"][0]["utilizationPct"], 35.0);
        assert_eq!(json["gpuAdapters"][0]["vramUsedMb"], 1024.0);
        assert_eq!(json["gpuAdapters"][0]["vramTotalMb"], 8192.0);
        assert!(json["gpuAdapters"][0].get("sharedUsedMb").is_none());
    }
}
