# Compiled Remote-Dots Apps

Prebuilt **Remote-Dots** and **RemoteDots AI** desktop/mobile installers synchronized between `compiled_apps/` and [`apps/web-frontend/public/downloads/`](../apps/web-frontend/public/downloads/):

## Desktop Installers (`compiled_apps/Dekstop apps/`)

- `Dekstop apps/Remote-Dots-Setup.exe` (~31.4 MiB) — Single-file Windows x64 installer for **Standard Remote-Dots** (`services/rustdesk`, AGPL-3.0, mirrored at `apps/web-frontend/public/downloads/Remote-Dots-Setup.exe`). Installs into `%LOCALAPPDATA%\Programs\Remote-Dots`, adds Start Menu & Desktop shortcuts, registers Windows Apps & Features uninstaller, and launches `Remote-Dots.exe`.
- `Dekstop apps/RemoteDots-AI-Desktop-Setup.exe` (~47.0 MiB) — Stable Tauri 2 Windows x64 NSIS installer for **RemoteDots AI** (`services/remotedots-ai/remotedots-ai-desktop`, `0.1.0-alpha.4`, bundles `uv.exe`, `pinchtab.exe`, `git-bash`, `remotedots-ai-server`, and `remotedots-ai-cli-proxy`; mirrored at `apps/web-frontend/public/downloads/RemoteDots-AI-Desktop-Setup.exe`).
- `Dekstop apps/RemoteDots-AI-Desktop-Beta-Setup.exe` (~47.1 MiB) — Latest beta Windows x64 NSIS installer (`0.1.0-alpha.4-beta`) with `main.ts` `provider_auth` persistence, `codex-direct-session.ts` dynamic model lookup, and `openai-adapter.ts` Codex tool-call routing fixes (mirrored at `apps/web-frontend/public/downloads/RemoteDots-AI-Desktop-Beta-Setup.exe`).
- `sharedots-remote-win64.zip` (~31.1 MiB) — Portable Windows x64 zip payload used by `services/rustdesk/scripts/build_windows_installer.ps1`.

## Android APKs (`compiled_apps/android/`)

- `android/sharedots-remote-android.apk` (~28.4 MiB) — Signed Android `arm64-v8a` APK for **Standard Remote-Dots** (mirrored at `apps/web-frontend/public/downloads/sharedots-remote-android.apk`).
- `android/remotedots-ai-mobile.apk` (~164.4 MiB) — Universal Android release APK (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`) built from `services/remotedots-ai/remotedots-ai-mobile` (Expo SDK 55 / React Native 0.83; mirrored at `apps/web-frontend/public/downloads/remotedots-ai-mobile.apk`).

## Web Download Integration (`apps/web-frontend`)

All staged installers are surfaced on the landing page (`/#download` light-themed download showcase) via `apps/web-frontend/src/lib/siteConfig.ts` (`DOWNLOAD_ASSETS`) and `apps/web-frontend/src/features/landing/download/DownloadSection.tsx`, with optional CDN/release URL overrides:

| Asset Key | Default Local Route | Env Override |
|---|---|---|
| `windowsInstaller` | `/downloads/Remote-Dots-Setup.exe` | `NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL` |
| `androidApk` | `/downloads/sharedots-remote-android.apk` | `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL` |
| `aiWindowsBetaInstaller` | `/downloads/RemoteDots-AI-Desktop-Beta-Setup.exe` | `NEXT_PUBLIC_AI_WINDOWS_BETA_DOWNLOAD_URL` |
| `aiWindowsStableInstaller` | `/downloads/RemoteDots-AI-Desktop-Setup.exe` | `NEXT_PUBLIC_AI_WINDOWS_STABLE_DOWNLOAD_URL` |
| `aiAndroidApk` | `/downloads/remotedots-ai-mobile.apk` | `NEXT_PUBLIC_AI_ANDROID_DOWNLOAD_URL` |

## Automatic & Manual Updates

- **Standard Remote-Dots (Windows):** `flutter build windows --release` runs `services/rustdesk/scripts/stage_compiled_apps.ps1 -Target windows` during the CMake Release install step, generating `sharedots-remote-win64.zip`, `Remote-Dots-Setup.exe` (via `build_windows_installer.ps1`), and copying into `apps/web-frontend/public/downloads/Remote-Dots-Setup.exe`. Move/copy updated `.exe` installers into `compiled_apps/Dekstop apps/` if maintaining the subfolder layout.
- **Standard Remote-Dots (Android):** `flutter build apk --release` (`assembleRelease`) runs `stage_compiled_apps.ps1 -Target android` to update `compiled_apps/android/sharedots-remote-android.apk` and `apps/web-frontend/public/downloads/sharedots-remote-android.apk`.
- **RemoteDots AI (Desktop & Mobile):** Follow Section 3 of [`docs/10_REMOTEDOTS_AI_GUIDE.md`](../docs/10_REMOTEDOTS_AI_GUIDE.md) and stage updated binaries into both `compiled_apps/Dekstop apps/` (or `compiled_apps/android/`) and `apps/web-frontend/public/downloads/`.

To manually re-stage Standard Remote-Dots artifacts from the repository root:

```powershell
pnpm remote:stage
```
