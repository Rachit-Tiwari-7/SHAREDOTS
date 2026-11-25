# Sharedots Remote Desktop (CrossDesk Integration)

This directory (`services/crossdesk`) contains the vendored and rebranded CrossDesk remote desktop client/host for Sharedots, isolated from `pnpm-workspace.yaml`.

## License & GPL-3.0 Compliance
- Upstream project: `https://github.com/kunkundi/crossdesk`
- License: **GNU GPL-3.0-only** (see `LICENSE` in this directory; original copyright notices are preserved).
- All modifications for Sharedots branding are maintained directly in `services/crossdesk` so distributed `.exe` and `.apk` builds comply with GPL-3.0 source availability.

## Rebranding & Preserved Features
- **Windows Desktop (`apps/desktop`)**:
  - Updated product metadata in `apps/desktop/resources/windows/crossdesk.rc`, `crossdesk_portable.rc`, and `version_info.rcinc` (`Sharedots Remote`, `Sharedots`).
  - Preserved `CrossDeskService` Windows startup/unattended service and `usbmmidd_v2` virtual display driver integration.
- **Android Mobile (`apps/android`)**:
  - Updated `applicationId` to `io.sharedots.remote` in `apps/android/app/build.gradle` (keeping `namespace = 'cn.crossdesk.mobile'` for JNI compatibility).
  - Updated app label to `Sharedots Remote` in `AndroidManifest.xml` and user-facing strings in `res/values/strings.xml`.
  - Preserved virtual trackpad, relative/absolute mouse, virtual mouse, and pinch-to-zoom controls.

## Local Build Toolchain Status (Windows)
- **Installed**:
  - MSVC 2022 BuildTools (`cl.exe` 14.44)
  - Java (`java.exe` / `JAVA_HOME=C:\Program Files\Java\jdk-25`)
- **Missing (required for local binary compilation)**:
  - `xmake` (>= 3.1.1) — needed to build Windows `.exe` (`xmake f -y -m release ; xmake`).
  - Android SDK (`compileSdk 36`, `ANDROID_HOME`), Android NDK (`28.2.13676358`), and `xmake` — needed to build Android `.apk` (`cd apps/android ; .\gradlew.bat assembleRelease`).
