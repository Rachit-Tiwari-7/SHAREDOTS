# Compiled Remote-Dots Apps

Prebuilt **Remote-Dots** release artifacts synced from `services/rustdesk`:

- `windows/Remote-Dots.exe` — Self-contained Windows x64 build (keep alongside its DLLs and `data/` folder).
- `sharedots-remote-win64.zip` — Portable Windows x64 archive (matches `apps/web-frontend/public/downloads/sharedots-remote-win64.zip`).
- `android/sharedots-remote-android.apk` — Signed Android `arm64-v8a` APK (matches `apps/web-frontend/public/downloads/sharedots-remote-android.apk`).

## Updating This Folder After a Build

Run from the repository root:

```powershell
pnpm remote:stage
```

This copies the latest Windows `Release/` build and Android `app-release.apk` into `compiled_apps/` and refreshes `apps/web-frontend/public/downloads/`.
