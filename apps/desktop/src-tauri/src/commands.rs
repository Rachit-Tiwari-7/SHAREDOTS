use crate::supervisor::DesktopSupervisorState;
use serde::Serialize;
use serde_json::Value;
use sharedots_daemon::hardware::discover_capabilities;
use sharedots_daemon::protocol::WorkerLimits;
use sharedots_daemon::supervisor::WorkerMetrics;
use tauri::State;

#[derive(Clone, Debug, Serialize)]
pub struct HostInfo {
    pub hostname: String,
    pub os: String,
    pub arch: String,
    pub cpu_cores: u32,
    pub cpu_model: String,
    pub memory_total_bytes: u64,
    pub gpu_models: Vec<String>,
    pub supported_runtimes: Vec<String>,
    pub python_version: Option<String>,
    pub numpy_version: Option<String>,
}

fn decode_invite_code(code: &str) -> Option<(String, String, String)> {
    let trimmed = code.trim();
    let token_part = if let Some(idx) = trimmed.find("sd_join_") {
        &trimmed[idx + "sd_join_".len()..]
    } else {
        return None;
    };

    let b64: String = token_part
        .chars()
        .take_while(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    if b64.is_empty() {
        return None;
    }

    let decoded = base64_url_decode(&b64)?;
    let parsed: Value = serde_json::from_slice(&decoded).ok()?;

    let c = parsed.get("c")?.as_str()?.to_string();
    let r = parsed.get("r")?.as_str()?.to_string();
    let t = parsed.get("t")?.as_str()?.to_string();

    Some((c, r, t))
}

fn base64_url_decode(input: &str) -> Option<Vec<u8>> {
    let mut s = input.replace('-', "+").replace('_', "/");
    while s.len() % 4 != 0 {
        s.push('=');
    }
    use std::io::Read;
    let mut reader = base64_reader(&s)?;
    let mut out = Vec::new();
    reader.read_to_end(&mut out).ok()?;
    Some(out)
}

fn base64_reader(s: &str) -> Option<impl std::io::Read> {
    let chars: Vec<u8> = s.bytes().collect();
    let mut bytes = Vec::new();
    let alphabet = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut buf = 0u32;
    let mut bits = 0;

    for &b in &chars {
        if b == b'=' {
            break;
        }
        let val = alphabet.iter().position(|&x| x == b)? as u32;
        buf = (buf << 6) | val;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            bytes.push((buf >> bits) as u8);
            buf &= (1 << bits) - 1;
        }
    }
    Some(std::io::Cursor::new(bytes))
}

#[tauri::command]
pub async fn get_worker_status(state: State<'_, DesktopSupervisorState>) -> Result<WorkerMetrics, String> {
    Ok(state.get_metrics().await)
}

#[tauri::command]
pub async fn get_host_info() -> Result<HostInfo, String> {
    tokio::task::spawn_blocking(|| {
        let limits = WorkerLimits {
            cpu_limit_percent: None,
            memory_limit_bytes: None,
            gpu_enabled: true,
        };
        let (caps, hw) = discover_capabilities("host-probe", limits, "online", true);
        HostInfo {
            hostname: caps.hostname,
            os: caps.operating_system,
            arch: caps.architecture,
            cpu_cores: caps.cpu.cores,
            cpu_model: caps.cpu.model,
            memory_total_bytes: caps.memory.total,
            gpu_models: caps.gpus.into_iter().map(|g| g.model).collect(),
            supported_runtimes: caps.supported_runtimes,
            python_version: hw.python_version,
            numpy_version: hw.numpy_version,
        }
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn join_room(
    state: State<'_, DesktopSupervisorState>,
    invite_code_or_url: String,
) -> Result<(), String> {
    let (coordinator, room_id, token) = if let Some(triple) = decode_invite_code(&invite_code_or_url) {
        triple
    } else {
        let coord = if invite_code_or_url.trim().is_empty() {
            "https://sharedots.onrender.com".to_string()
        } else {
            invite_code_or_url.trim().to_string()
        };
        (
            coord,
            "default-room".to_string(),
            "sec_default".to_string(),
        )
    };

    state
        .join(coordinator, room_id, token)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn disconnect_room(state: State<'_, DesktopSupervisorState>) -> Result<(), String> {
    state.disconnect().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub fn toggle_pause(state: State<'_, DesktopSupervisorState>, paused: bool) -> Result<(), String> {
    state.toggle_pause(paused);
    Ok(())
}

#[tauri::command]
pub async fn update_limits(
    state: State<'_, DesktopSupervisorState>,
    cpu_limit: Option<f64>,
    memory_limit_mb: Option<u64>,
    gpu: Option<bool>,
) -> Result<(), String> {
    state
        .set_limits(cpu_limit, memory_limit_mb, gpu.unwrap_or(false))
        .await;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_decode_invite_code_valid() {
        let code = "sd_join_eyJjIjoiaHR0cDovLzEyNy4wLjAuMTo0MDAwIiwiciI6InJvb20tMSIsInQiOiJzZWMtMSJ9";
        let res = decode_invite_code(code).expect("should decode valid invite code");
        assert_eq!(res.0, "http://127.0.0.1:4000");
        assert_eq!(res.1, "room-1");
        assert_eq!(res.2, "sec-1");
    }

    #[test]
    fn test_decode_invite_code_embedded_in_url() {
        let url = "http://localhost:3000/join#sd_join_eyJjIjoiaHR0cDovLzEyNy4wLjAuMTo0MDAwIiwiciI6InJvb20tMSIsInQiOiJzZWMtMSJ9";
        let res = decode_invite_code(url).expect("should decode embedded code");
        assert_eq!(res.0, "http://127.0.0.1:4000");
        assert_eq!(res.1, "room-1");
        assert_eq!(res.2, "sec-1");
    }

    #[test]
    fn test_decode_invite_code_invalid() {
        assert!(decode_invite_code("").is_none());
        assert!(decode_invite_code("sd_join_").is_none());
        assert!(decode_invite_code("sd_join_invalid_non_json").is_none());
    }
}
