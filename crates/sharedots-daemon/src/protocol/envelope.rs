use super::serde_helpers::de_u64;
use anyhow::{bail, Context, Result};
use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

pub const PROTOCOL_VERSION: u32 = 1;
pub const MAX_CONTROL_FRAME_BYTES: usize = 256 * 1024;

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
