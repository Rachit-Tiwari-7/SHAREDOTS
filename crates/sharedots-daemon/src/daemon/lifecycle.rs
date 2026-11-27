use tokio::sync::watch;

async fn wait_for_os_shutdown() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{signal, SignalKind};
        if let Ok(mut term) = signal(SignalKind::terminate()) {
            tokio::select! {
                _ = tokio::signal::ctrl_c() => {},
                _ = term.recv() => {},
            }
        } else {
            let _ = tokio::signal::ctrl_c().await;
        }
    }
    #[cfg(not(unix))]
    {
        let _ = tokio::signal::ctrl_c().await;
    }
}

pub async fn wait_for_shutdown(shutdown_rx: &mut Option<watch::Receiver<bool>>) {
    if let Some(ref mut rx) = shutdown_rx {
        tokio::select! {
            _ = wait_for_os_shutdown() => {},
            _ = rx.changed() => {},
        }
    } else {
        wait_for_os_shutdown().await;
    }
}
