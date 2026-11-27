const DEFAULT_SITE_URL = "https://sharedots.dev";

export const DEFAULT_COORDINATOR_URL = (
  process.env.NEXT_PUBLIC_COORDINATOR_URL ||
  process.env.COORDINATOR_URL ||
  "https://sharedots.onrender.com"
).replace(/\/+$/, "");

export const LOCAL_COORDINATOR_URL = (
  process.env.NEXT_PUBLIC_LOCAL_COORDINATOR_URL ||
  "http://localhost:4000"
).replace(/\/+$/, "");

export function getSiteUrl(): string {
  const explicit =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  const candidate = (explicit || DEFAULT_SITE_URL).trim();
  const normalized = /^https?:\/\//i.test(candidate)
    ? candidate
    : `https://${candidate}`;

  return normalized.replace(/\/+$/, "");
}

export const SITE_META = {
  name: "Sharedots",
  title: "Sharedots | Universal Distributed Compute Network",
  ogTitle: "Sharedots — Pool Idle Compute Across Every Machine in Your Mesh",
  description:
    "Sharedots turns laptops, workstations, and cloud nodes into one distributed compute mesh—execute Python @remote, WASM, OCI, and WebGPU workloads and stream 60fps P2P desktops with Remote-Dots.",
  shortDescription:
    "Pool idle CPU, RAM, and GPU across machines into one distributed compute mesh with 60fps P2P Remote-Dots desktop streaming.",
  repoUrl: "https://github.com/Rachit-Tiwari-7/SHAREDOTS",
  githubStars: 2,
  ogImagePath: "/og-preview.jpg",
  iconPath: "/sharedots-icon.png",
  faviconPath: "/favicon.svg",
};

export const DOWNLOAD_ASSETS = {
  windowsInstaller:
    process.env.NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL || "/downloads/Remote-Dots-Setup.exe",
  androidApk:
    process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL || "/downloads/sharedots-remote-android.apk",
  aiWindowsBetaInstaller:
    process.env.NEXT_PUBLIC_AI_WINDOWS_BETA_DOWNLOAD_URL ||
    "/downloads/RemoteDots-AI-Desktop-Beta-Setup.exe",
  aiWindowsStableInstaller:
    process.env.NEXT_PUBLIC_AI_WINDOWS_STABLE_DOWNLOAD_URL ||
    "/downloads/RemoteDots-AI-Desktop-Setup.exe",
  aiAndroidApk:
    process.env.NEXT_PUBLIC_AI_ANDROID_DOWNLOAD_URL || "/downloads/remotedots-ai-mobile.apk",
} as const;
