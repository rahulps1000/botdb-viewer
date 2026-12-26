import { defineConfig } from "@playwright/test";

const url = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/warm-up.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: url },
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 700 }, hasTouch: true } },
    { name: "tablet", use: { viewport: { width: 768, height: 900 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: "node mock/dev.ts -p 3100", url, timeout: 120_000 },
});
