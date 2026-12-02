import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "*.spec.ts",
  use: {
    baseURL: "http://127.0.0.1:4181/tests/browser/",
    browserName: "chromium",
  },
  webServer: {
    command: "npm run browser:fixture",
    port: 4181,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
