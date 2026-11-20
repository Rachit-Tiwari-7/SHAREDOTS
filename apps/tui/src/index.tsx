#!/usr/bin/env node
import { render } from "ink";
import React from "react";
import App, { AppProps } from "./app.js";

export function enterAlternateScreen(): void {
  // Enter alternate screen buffer & clear screen & hide cursor
  process.stdout.write("\x1b[?1049h\x1b[H\x1b[?25l");
}

export function restoreNormalScreen(): void {
  // Restore main screen buffer & show cursor
  process.stdout.write("\x1b[?1049l\x1b[?25h");
}

export async function runTui(props?: AppProps): Promise<void> {
  enterAlternateScreen();

  let isExiting = false;
  const cleanup = () => {
    if (isExiting) return;
    isExiting = true;
    restoreNormalScreen();
  };

  process.on("exit", cleanup);
  process.on("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });

  try {
    const { waitUntilExit } = render(
      <App
        {...props}
        onExit={() => {
          cleanup();
          process.exit(0);
        }}
      />,
    );
    await waitUntilExit();
  } finally {
    cleanup();
  }
}

// Auto-run if executed directly as script
const argv1 = (process.argv[1] || "").replace(/\\/g, "/");
const isMain =
  argv1.endsWith("dist/index.js") ||
  argv1.endsWith("src/index.tsx") ||
  argv1.includes("sharedots-tui");

if (isMain) {
  runTui().catch((err) => {
    restoreNormalScreen();
    console.error("Sharedots TUI fatal error:", err);
    process.exit(1);
  });
}
