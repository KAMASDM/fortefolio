import { defineConfig } from "@playwright/test";

// PW_PORT lets two runs share one machine: each gets its own server and
// its own results folder.
const port = Number(process.env.PW_PORT) || 5180;
const base = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "**/*.spec.js",
  outputDir: port === 5180 ? "test-results" : `test-results-${port}`,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: base,
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx vite --config tests/browser/vite.config.js --port ${port}`,
    url: base,
    reuseExistingServer: false,
  },
});
