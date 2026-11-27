# Compiled Remote-Dots Apps

Prebuilt **Remote-Dots** release artifacts synced from `services/rustdesk`:

- `Remote-Dots-Setup.exe` — Single-file Windows x64 installer (matches `apps/web-frontend/public/downloads/Remote-Dots-Setup.exe`). Installs into `%LOCALAPPDATA%\Programs\Remote-Dots`, adds Start Menu & Desktop shortcuts, registers Windows Apps & Features uninstaller, and launches `Remote-Dots.exe`.
- `RemoteDots-AI-Desktop-Setup.exe` — Stable Tauri 2 Windows x64 NSIS installer built from `services/remotedots-ai/remotedots-ai-desktop` (`0.1.0-alpha.4`, bundles `uv.exe`, `pinchtab.exe`, `git-bash`, `remotedots-ai-server`, and `remotedots-ai-cli-proxy`).
- `RemoteDots-AI-Desktop-Beta-Setup.exe` — Latest beta Windows x64 NSIS installer (`0.1.0-alpha.4-beta`) with `main.ts` `provider_auth` persistence, `codex-direct-session.ts` dynamic model lookup, and `openai-adapter.ts` Codex tool-call routing fixes.
- `windows/Remote-Dots.exe` — Unpacked self-contained Windows x64 build (kept locally; keep alongside its DLLs and `data/` folder).
- `sharedots-remote-win64.zip` — Portable Windows x64 zip payload used by `build_windows_installer.ps1`.
- `android/sharedots-remote-android.apk` — Signed Android `arm64-v8a` APK (matches `apps/web-frontend/public/downloads/sharedots-remote-android.apk`).
- `android/remotedots-ai-mobile.apk` — Universal Android release APK (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`) built from `services/remotedots-ai/remotedots-ai-mobile` (Expo SDK 55 / React Native 0.83).

## Automatic & Manual Updates

Release builds automatically stage artifacts into `compiled_apps/` and `apps/web-frontend/public/downloads/`:

- **Windows:** `flutter build windows --release` runs `services/rustdesk/scripts/stage_compiled_apps.ps1 -Target windows` during the CMake Release install step, then builds `Remote-Dots-Setup.exe` via `services/rustdesk/scripts/build_windows_installer.ps1`.
- **Android:** `flutter build apk --release` (Gradle `assembleRelease`) runs `stage_compiled_apps.ps1 -Target android` on Windows (or copies the APK directly on macOS/Linux).

To manually re-stage both platforms from the repository root:

```powershell
pnpm remote:stage
```
