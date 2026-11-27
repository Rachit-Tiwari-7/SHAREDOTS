# RemoteDots AI User & Update Guide

RemoteDots AI lets you control your Windows/macOS/Linux desktop from your Android phone using **voice/chat AI** or a **virtual controller**, over peer-to-peer WebRTC video + Cloudflare Tunnel signaling.

> **Which app do I want? (Download via `/#download` in the web app or `compiled_apps/`)**
> - **RemoteDots AI (`RemoteDots-AI-Desktop-Beta-Setup.exe` / `RemoteDots-AI-Desktop-Setup.exe` + `remotedots-ai-mobile.apk`):** Autonomous AI agent (CLI, GUI vision, browser automation) + landscape virtual joystick controller. *(Does **not** support tap-to-click or a laptop-style trackpad on the video feed.)*
> - **Standard Remote-Dots (`Remote-Dots-Setup.exe` + `sharedots-remote-android.apk`):** Classic RustDesk direct touch/trackpad remote desktop without the AI agent.
>
> Interactive web walkthroughs are available at `/how-it-works` and `/animated-explainer` (GSAP ScrollTrigger + Lenis).

---

## All Available Features (At a Glance)

| Feature | What it does | Where to try it |
|---|---|---|
| **AI Chat & Voice Commands** | Speak or type instructions; the agent clicks, runs CLI commands, or automates Chrome | Type or tap **Mic** in the bottom bar (or **Mic** on the HUD pill in fullscreen) |
| **Stop & Undo** | Cancel a running task anytime, or undo the last completed CLI/GUI action | Red **Stop** button or **Undo** arrow beside the text input bar |
| **5 Adaptive Screen Layouts** | Switch between `Split View`, `Video Focus`, `Thread Focus` (portrait) and `Side-by-Side`, `Fullscreen Video` (landscape) | Top-left **`≡` menu** |
| **Zoom & Pan Video** | Zoom up to `3x` above fill scale to read small text | Two-finger **pinch**, one-finger **drag** while zoomed, **double-tap** to reset |
| **Virtual Joystick Controller** | Direct mouse move, left-click/hold-drag (`L`), right-click (`R`), continuous scroll (`▲`/`▼`), and shortcut keys | Rotate to **Landscape** → **`≡` → `Fullscreen Video`** → tap the **Hand** button on the HUD pill |
| **Quick Action Pills** | Up to 4 one-tap suggested clicks, scrolls, or hotkeys above the HUD pill | Appears automatically in `Video Focus` / `Fullscreen Video` when Manual mode is off |
| **Dual Models (`Chat` + `Agent`)** | Use a fast model for chat/voice and a stronger model for desktop execution | **`≡` → Settings** or tap the **`Chat / Agent` model chip** above the message box |
| **CLI Subscription Mode (`SUB`)** | Use **ChatGPT Plus/Pro (Codex)**, **Claude Pro/Max**, or **Gemini Advanced** logins instead of paid API keys | Start proxy on Desktop (`Start`) → toggle ON under **Subscription Mode** on Mobile |
| **Vision Grounding Backends** | Choose `OmniParser + PyAutoGUI`, `Gemini Computer Use`, `Accessibility Tree`, or OpenRouter vision models | **`≡` → Settings → Computer Use Backend** |
| **Speech-to-Text** | Transcribe voice with `Gemini`, `OpenAI Whisper`, `OpenRouter`, or disable for text-only | **`≡` → Settings → Speech-to-Text** |
| **Extended Thinking** | Show step-by-step model reasoning between actions | **`≡` → Settings → Thinking** |
| **Custom Instructions** | Append up to 4,000 chars of persistent personal rules (shell, project paths, safety rules) | **`≡` → Settings → Custom Instructions** |
| **Keep Awake & Away Mode** | Prevent PC sleep or lock the desktop display behind a PIN privacy overlay from your phone | **`≡` → Settings → Device Controls** |
| **Safety Approval Prompts** | Risky commands pause and ask for your tap confirmation before running | Appears automatically in the chat thread (`Dual-Tool Evaluator`) |
| **Session History & Temp QR** | Save/restore past runs locally, or scan a one-off **Temp QR** that saves no credentials | **`≡` → History / New Session**, or **Temp QR** on Desktop `Home` |
| **Built-in Skills & Browser** | Automated workflows (`ide-chat`, `web-research`, `office-documents`, `cli-command-patterns`, PinchTab Chrome control) | Desktop **`Skills`** tab (auto-used by the agent when needed) |

---

## 1. Quick Start (First-Time Setup)

### Step 1 — Install & Open Desktop
1. Download from `/#download` or install `compiled_apps/Dekstop apps/RemoteDots-AI-Desktop-Setup.exe` (stable) or `compiled_apps/Dekstop apps/RemoteDots-AI-Desktop-Beta-Setup.exe` (latest beta) and open **RemoteDots AI Desktop**.
2. Wait until the server status shows **Running** (first launch sets up the Python backend and Cloudflare tunnel automatically).

### Step 2 — Add an AI Provider (API Key OR Subscription)
Open **Settings** in Desktop and pick at least one:
- **Option A — Subscription Login (No API Key Required):**
  1. Sign in once to your CLI (`codex` for OpenAI/ChatGPT Plus, `claude` for Anthropic, or `gemini` for Google), or click **Sign in** beside the provider in Desktop Settings.
  2. Click **`Start`** beside that provider (ports: Claude `3456`, Gemini `3457`, OpenAI/Codex `3458`).
  3. Wait 2–5 seconds until the dot turns **green** and **`Stop`** becomes active, then click **`Test`** to confirm **`Connected`**.
     > *Note:* For OpenAI Codex OAuth, `remotedots-ai-cli-proxy` reads your active model slug from `~/.codex/config.toml` (falling back to `~/.codex/models_cache.json`).
- **Option B — API Key:**
  - Paste a **Gemini**, **OpenAI**, **Anthropic**, or **OpenRouter** API key and click **Save Settings**.

*(Permanent QR pairing requires at least one key or an active CLI proxy configured on desktop.)*

### Step 3 — Pair Your Android Phone
1. Install `compiled_apps/android/remotedots-ai-mobile.apk`.
2. Ensure your phone has a screen lock / biometrics enabled (fingerprint, face, or PIN).
3. Open the app:
   - Tap **`Connect`** (or **`Temp Connection`** for a one-off session) and scan the QR code shown on Desktop **`Home`**.
   - Or tap **`Enter Manually`** to connect with **Token**, **Host IP**, and **Port** (`8000`).

### Step 4 — Enable `SUB` Mode on Mobile (If Using CLI Proxy)
1. On Mobile, open **`≡` → Settings → `SUBSCRIPTION MODE`**.
2. Tap the refresh icon (`↻`) if the status dot isn't green yet.
3. Turn the toggle **ON** for your running provider (**Gemini**, **Anthropic**, or **OpenAI (Codex)**).
4. Pick matching **Conversation Model** and **Execution Model** cards (`GPT-5.4` / `GPT-5.4 Mini` for OpenAI, `Claude Sonnet/Opus 4.6` for Anthropic, `Gemini 2.5/3 Flash` for Gemini). Active subscription models show a blue **`SUB`** badge.
   - *Tip:* With CLI Proxy enabled on Execution Model, keep **Computer Use Backend** on **`OmniParser + PyAutoGUI`** (local) or a configured vision backend because CLI proxy text sessions show `NO VISION` and rely on your Computer Use Backend for screenshots/clicks.

---

## 2. Using the Joystick Controller (Manual Control)

`remotedots-ai-mobile` uses a landscape gamepad-style overlay (`ManualControlOverlay`) rather than tapping directly on the video:

1. Rotate your phone to **Landscape**.
2. Open top-left **`≡`** and select **`Fullscreen Video`**.
3. Make sure the bottom HUD pill says **`Ready`**, then tap the **Hand icon** (it turns amber and switches to **`Manual`**).
4. Controls:
   - **Bottom-Left Joystick:** Drag to move the desktop mouse cursor (~30 fps updates).
   - **`L` Button (Bottom-Right):** Tap to left-click. **Hold `L`** (turns amber) while moving the **joystick** with your left thumb to drag windows or highlight text.
   - **`R` Button (Bottom-Right):** Tap to right-click.
   - **`▲` / `▼` Buttons:** Tap to scroll `5` clicks; hold longer than `250 ms` to repeat every `80 ms`.
   - **Key Strip (Bottom-Center, swipe left/right):** `Esc`, `Tab`, `Enter`, `Bksp`, `Del`, `Copy` (`Ctrl+C`), `Paste` (`Ctrl+V`), `Undo` (`Ctrl+Z`), `Save` (`Ctrl+S`), and `←`, `↑`, `↓`, `→`.

---

## 3. How to Update & Rebuild Properly

Whenever you pull updates or modify code in `services/remotedots-ai/`, rebuild in this order so all staged installers in `compiled_apps/` stay in sync:

### A. Update `remotedots-ai-cli-proxy` (Subscription Proxy)
```powershell
cd D:\SHAREDOTS\services\remotedots-ai\remotedots-ai-cli-proxy
npm install
npm run build
```
*(Quick local test without rebuilding the `.exe`: copy `dist\*` into `"$env:LOCALAPPDATA\RemoteDots AI Desktop\resources\remotedots-ai-cli-proxy\dist"`, then click **Stop** → **Start** in Desktop Settings.)*

### B. Rebuild Desktop App (`.exe`)
Requires Node.js, Rust (`rustup`), Visual Studio C++ build tools, and Git Bash (`stage-desktop-resources.sh` copies your existing `remotedots-ai-cli-proxy/dist/` without rebuilding it, so run Step A first if you modified the proxy):
```powershell
cd D:\SHAREDOTS\services\remotedots-ai
bash scripts/stage-desktop-resources.sh
cd remotedots-ai-desktop
npm ci
npx tauri build --bundles nsis
```
Copy the built installer into `compiled_apps/Dekstop apps/` and `apps/web-frontend/public/downloads/`:
```powershell
Copy-Item "src-tauri\target\release\bundle\nsis\*.exe" "D:\SHAREDOTS\compiled_apps\Dekstop apps\RemoteDots-AI-Desktop-Setup.exe" -Force
Copy-Item "src-tauri\target\release\bundle\nsis\*.exe" "D:\SHAREDOTS\apps\web-frontend\public\downloads\RemoteDots-AI-Desktop-Setup.exe" -Force
```

### C. Rebuild Android App (`.apk`) on Windows
Requires **JDK 17** (`JAVA_HOME`) and Android SDK/NDK (`27.1.12297006`). Use a short junction `D:\m` on Windows so CMake/Ninja C++ paths stay under the 260-character limit while Gradle keeps `projectRoot` resolved to the real directory:
```powershell
$jdk17 = "$env:USERPROFILE\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2"
$env:JAVA_HOME = $jdk17
$env:Path = "$jdk17\bin;$env:Path"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

cmd /c mklink /J D:\m D:\SHAREDOTS\services\remotedots-ai\remotedots-ai-mobile
Push-Location D:\m\android
.\gradlew.bat assembleRelease --no-daemon
Pop-Location
cmd /c rmdir D:\m

Copy-Item "D:\SHAREDOTS\services\remotedots-ai\remotedots-ai-mobile\android\app\build\outputs\apk\release\app-release.apk" `
  "D:\SHAREDOTS\compiled_apps\android\remotedots-ai-mobile.apk" -Force
```
> **Build hygiene:** `tailwind.config.js` anchors `content` paths via `__dirname` and `android/app/build.gradle` resolves `projectRoot` via `toRealPath()`. If you clean Gradle/Metro caches (`%TEMP%\metro-cache`, `android/app/build/generated/assets/react/release`), verify the APK stays universal (`~164 MiB` with all 4 ABIs) and `assets/index.android.bundle` contains `#095bb9` and `$compiled` before distributing.

### D. Live-Patching the Running App vs Rebuilding the `.exe`

The installed Desktop app keeps its sidecar runtimes as plain files under `"$env:LOCALAPPDATA\RemoteDots AI Desktop\resources\"` (`remotedots-ai-cli-proxy/`, `remotedots-ai-server/`, `uv.exe`, `pinchtab.exe`, `git-bash/`). Depending on what you changed, you can patch the live app immediately or rebuild the `.exe`:

1. **Instant Live Patch (No `.exe` Rebuild Needed for Proxy / Server / Settings):**
   - **CLI Proxy (`remotedots-ai-cli-proxy`):** After `npm run build`, sync the compiled JS to the installed app and restart only that proxy:
     ```powershell
     Copy-Item "D:\SHAREDOTS\services\remotedots-ai\remotedots-ai-cli-proxy\dist\*" `
       "$env:LOCALAPPDATA\RemoteDots AI Desktop\resources\remotedots-ai-cli-proxy\dist" -Recurse -Force
     ```
     Then click **Stop** → **Start** on that provider in Desktop **Settings** (or kill the `node.exe` proxy process on ports `3456`–`3458` so the Desktop watchdog restarts it within 30s).
   - **Python Server (`remotedots-ai-server`):** Copy updated `.py` / `.md` files into `"$env:LOCALAPPDATA\RemoteDots AI Desktop\resources\remotedots-ai-server\"` and click **Stop Server** → **Start Server** on Desktop **Home**.
   - **Live Settings (`settings.json`):** Changes to `"$env:USERPROFILE\.remotedots-ai\settings.json"` are hot-reloaded by the Python server automatically. To push updated proxy availability straight to an already-connected phone without reconnecting, trigger:
     ```powershell
     Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/notify-proxy-change" -Method Post -ContentType "application/json" -Body "{}"
     ```
     *(If Desktop UI was already open before editing `settings.json`, restart Desktop before clicking **Save Settings** so old UI state does not overwrite the file.)*

2. **When You Must Rebuild the `.exe` Installer (`Step B`):**
   - Changes inside `remotedots-ai-desktop/src/` (such as `main.ts` or `styles.css`) or `remotedots-ai-desktop/src-tauri/src/` (Rust backend) are compiled into the Tauri executable itself—run **Step A** (if proxy changed) + **Step B** to produce a new `compiled_apps/Dekstop apps/RemoteDots-AI-Desktop-Setup.exe` and sync to `apps/web-frontend/public/downloads/` before reinstalling.

---

## 4. Common Troubleshooting

- **Mobile shows `"Proxy not running on desktop"` or Desktop shows `"No proxy URL configured"`:**
  - Confirm `C:\Users\<you>\.remotedots-ai\settings.json` has `"provider_auth": { "<provider>": { "mode": "cli_proxy", "proxy_url": "http://localhost:<port>" } }`, click **`Start`** again (green dot), then tap **`↻`** in Mobile `SUBSCRIPTION MODE`.
- **Codex returns `400 model_not_found` (`model_not_in_accessible_catalog`):**
  - Check your `~/.codex/config.toml` (`model = "..."`) and `~/.codex/models_cache.json`, rebuild `remotedots-ai-cli-proxy` (`npm run build`), and restart the OpenAI proxy (`Stop` → `Start`) so `CodexDirectSession` loads your account's active model slug.
- **No `Manual` hand button on Mobile HUD:**
  - The hand button only appears in **Landscape → `Fullscreen Video`** when the AI state is `Ready` (idle).
