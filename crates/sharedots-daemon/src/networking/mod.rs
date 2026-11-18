pub mod artifacts;

use crate::protocol::{compute_request_signature, now_sec};
use anyhow::{Context, Result};
use rand::Rng;
use std::time::Duration;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::http::HeaderValue;
use tokio_tungstenite::{connect_async, MaybeTlsStream, WebSocketStream};
use url::Url;

pub type WsStream = WebSocketStream<MaybeTlsStream<tokio::net::TcpStream>>;

pub fn http_to_ws_url(coordinator_url: &str) -> Result<String> {
    let mut url = Url::parse(coordinator_url).context("invalid coordinator URL")?;
    match url.scheme() {
        "http" => url.set_scheme("ws").map_err(|_| anyhow::anyhow!("scheme switch failed"))?,
        "https" => url.set_scheme("wss").map_err(|_| anyhow::anyhow!("scheme switch failed"))?,
        "ws" | "wss" => {}
        other => anyhow::bail!("unsupported coordinator URL scheme: {}", other),
    }
    url.set_path("/ws");
    Ok(url.to_string())
}

pub async fn connect_authenticated_ws(
    coordinator_url: &str,
    room_id: &str,
    room_secret: &str,
    worker_id: &str,
) -> Result<WsStream> {
    let ws_url = http_to_ws_url(coordinator_url)?;
    let ts = now_sec();
    let sig = compute_request_signature(room_secret, "GET", "/ws", ts, room_id);

    let mut req = ws_url.clone().into_client_request()?;
    let headers = req.headers_mut();
    headers.insert("x-sharedots-room", HeaderValue::from_str(room_id)?);
    headers.insert("x-sharedots-ts", HeaderValue::from_str(&ts.to_string())?);
    headers.insert("x-sharedots-sig", HeaderValue::from_str(&sig)?);
    headers.insert("x-sharedots-worker-id", HeaderValue::from_str(worker_id)?);

    let (ws_stream, _resp) = connect_async(req)
        .await
        .with_context(|| format!("failed to connect WebSocket to {}", ws_url))?;
    Ok(ws_stream)
}

/// Exponential backoff with full jitter, capped at 30 seconds.
pub fn compute_backoff(attempt: u32) -> Duration {
    let exp = 2u64.saturating_pow(attempt.min(5));
    let base_ms = (500u64.saturating_mul(exp)).min(30_000);
    let jitter_ms = rand::thread_rng().gen_range(0..=(base_ms / 2).max(1));
    Duration::from_millis((base_ms / 2) + jitter_ms)
}
