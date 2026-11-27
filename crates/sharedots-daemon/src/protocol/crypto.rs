use super::messages::TaskManifest;
use hmac::{Hmac, Mac};
use sha2::Sha256;

type HmacSha256 = Hmac<Sha256>;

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
