import { defineConfig } from "@playwright/test";

export default defineConfig({ testDir: "./tests",
  globalSetup: "./tests/preview.ts",
  use: { baseURL: "http://127.0.0.1:4173", channel: process.platform === "win32" ? "msedge" : "chromium" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true } }
  ],
});
