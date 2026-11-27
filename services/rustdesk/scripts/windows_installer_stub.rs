use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, ExitCode};

static PAYLOAD_ZIP: &[u8] = include_bytes!(env!("REMOTE_DOTS_PAYLOAD_ZIP"));
static INSTALL_PS1: &str = include_str!(env!("REMOTE_DOTS_INSTALL_PS1"));

fn extract_via_powershell(zip_path: &Path, dest_dir: &Path) -> Result<(), String> {
    let ps_cmd = format!(
        "Expand-Archive -LiteralPath '{}' -DestinationPath '{}' -Force",
        zip_path.display().to_string().replace('\'', "''"),
        dest_dir.display().to_string().replace('\'', "''"),
    );
    let status = Command::new("powershell")
        .args(["-NoLogo", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", &ps_cmd])
        .status()
        .map_err(|e| format!("Failed to invoke PowerShell: {e}"))?;
    if !status.success() {
        return Err(format!("Expand-Archive exited with status {status}"));
    }
    Ok(())
}

fn run() -> Result<(), String> {
    let args: Vec<String> = env::args().collect();
    let work_dir = env::temp_dir().join(format!("remote-dots-setup-{}", std::process::id()));
    fs::create_dir_all(&work_dir).map_err(|e| format!("Failed to create temp dir: {e}"))?;

    let payload_path = work_dir.join("payload.zip");
    fs::write(&payload_path, PAYLOAD_ZIP).map_err(|e| format!("Failed to write payload: {e}"))?;

    let result = if args.len() >= 3 && args[1] == "--extract-only" {
        let dest = PathBuf::from(&args[2]);
        fs::create_dir_all(&dest).map_err(|e| format!("Failed to create target dir: {e}"))?;
        extract_via_powershell(&payload_path, &dest)
    } else {
        let script_path = work_dir.join("install-remote-dots.ps1");
        fs::write(&script_path, INSTALL_PS1)
            .map_err(|e| format!("Failed to write installer script: {e}"))?;

        println!("Remote-Dots Desktop Installer");
        println!("Extracting application files and configuring shortcuts...");

        let status = Command::new("powershell")
            .args([
                "-NoLogo",
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-File",
                &script_path.to_string_lossy(),
                "-PayloadZip",
                &payload_path.to_string_lossy(),
            ])
            .status()
            .map_err(|e| format!("Failed to run installer script: {e}"))?;

        if status.success() {
            Ok(())
        } else {
            Err(format!("Installer exited with status {status}"))
        }
    };

    let _ = fs::remove_dir_all(&work_dir);
    result
}

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            eprintln!("Installation error: {err}");
            ExitCode::FAILURE
        }
    }
}
