# Sharedots Remote-Dots — RustDesk Integration

## Upstream Source & Licensing (AGPL-3.0)

- **Upstream Repository:** `https://github.com/rustdesk/rustdesk` (commit `a0c0963c483fc8f1aeed4547787d1673adcb583c`)
- **Submodule (`libs/hbb_common`):** `https://github.com/rustdesk/hbb_common`
- **License:** GNU Affero General Public License v3.0 (`AGPL-3.0`).
  All upstream `LICENCE` / `LICENSE` files, copyright headers, and AGPL-3.0 notices are preserved intact in `services/rustdesk/`. Only user-visible product branding has been customized to **Remote-Dots**.

## Customizations

1. **Branding & Visual Identity (`Remote-Dots`):**
   - Pure-black (`#000000`) + glowing-white (`#FFFFFF`) Sharedots circuit S-curve with three terminal nodes.
   - **Windows (`Remote-Dots.exe`):** Minimalist monitor outline with centered S-curve circuit logo (`res/icon.ico`, `res/tray-icon.ico`, `flutter/windows/runner/resources/app_icon.ico`, `flutter/assets/icon.svg` / PNGs). Windows version resources (`ProductName = "Remote-Dots"`, `FileDescription = "Remote-Dots"`, `OriginalFilename = "Remote-Dots.exe"`, service description `"Remote-Dots Service"`).
   - **Android (`io.sharedots.remote`):** Minimalist smartphone outline with centered S-curve circuit logo (`drawable-nodpi/mobile_brand.png`, `#000000` `ic_launcher_background`, adaptive `ic_launcher.xml` with 18% safe-zone inset, and legacy `mipmap-*` PNGs).
2. **Clean English-First UX:**
   - Defaults to English (`en`) on first launch regardless of system locale.
   - Disables first-run "What's New" / changelog modals, sponsor banners, announcement/news inbox buttons, unread notification badges, and update-check `!` dots.
3. **Android Monochrome Theme & MPIN + Biometric Lock:**
   - Monochrome `#000000` / `#FFFFFF` / `#F4F4F5` theme.
   - Launch-time 4+ digit numeric MPIN gate (per-PIN random salt + SHA-256 hash) with `Show`/`Hide` toggle, optional biometric unlock, and Settings controls.
4. **High-Performance Video & Quality Defaults:**
   - Hardware video encode/decode enabled by default (`hwcodec` / MediaCodec).
   - Defaults to 60 fps and balanced/high quality with sharp text rendering.
5. **Self-Hosted Server & Build-Time Config:**
   - Docker Compose setup in `services/rustdesk/docker/` (`hbbs` + `hbbr`).
   - Supports baking `RENDEZVOUS_SERVER` and `RS_PUB_KEY` at build time via environment variables while allowing runtime overrides in Settings.

## Build Instructions

### Prerequisites
- Rust toolchain (`cargo` / `rustc`) + `cargo-ndk` (for Android)
- Flutter `3.24.5`
- `vcpkg` (`VCPKG_ROOT` set) with dependencies from `vcpkg.json`
- LLVM/Clang (for `bindgen`)
- Android SDK & NDK (`r28c` / `28.2.13676358`) for Android builds

### Windows (x64)
```powershell
$env:RENDEZVOUS_SERVER = "your-server.example.com" # optional
$env:RS_PUB_KEY = "your-public-key"                # optional
python build.py --portable --flutter --skip-portable-pack --hwcodec --vram
```

### Android (ARM64)
```powershell
cd flutter
flutter build apk --release --target-platform android-arm64
```
