# Compiled Remote-Dots Apps

Prebuilt **Remote-Dots** release artifacts synced from `services/rustdesk`:

- `windows/Remote-Dots.exe` — Self-contained Windows x64 build (keep alongside its DLLs and `data/` folder).
- `sharedots-remote-win64.zip` — Portable Windows x64 archive (matches `apps/web-frontend/public/downloads/sharedots-remote-win64.zip`).
- `android/sharedots-remote-android.apk` — Signed Android `arm64-v8a` APK (matches `apps/web-frontend/public/downloads/sharedots-remote-android.apk`).

## Automatic & Manual Updates

Release builds automatically stage artifacts into `compiled_apps/` and `apps/web-frontend/public/downloads/`:

- **Windows:** `flutter build windows --release` runs `services/rustdesk/scripts/stage_compiled_apps.ps1 -Target windows` during the CMake Release install step.
- **Android:** `flutter build apk --release` (Gradle `assembleRelease`) runs `stage_compiled_apps.ps1 -Target android` on Windows (or copies the APK directly on macOS/Linux).

To manually re-stage both platforms from the repository root:

```powershell
pnpm remote:stage
```
