import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webPort = 4173;
const configDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(configDir, "../..");

export default defineConfig({
  testDir: "./e2e",
  outputDir: "../../test-results/web-ui",
  snapshotPathTemplate:
    "{testDir}/__screenshots__/{testFilePath}/{arg}{ext}",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      animations: "disabled",
      maxDiffPixelRatio: 0.02,
    },
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://app.localhost:${webPort}`,
    channel: "chrome",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    reducedMotion: "reduce",
    trace: "off",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `node node_modules/vite/bin/vite.js apps/medcortex-web --mode e2e --host 0.0.0.0 --port ${webPort}`,
    cwd: repoRoot,
    env: {
      ...process.env,
      VITE_APP_ENV: "local",
      VITE_PUBLIC_APP_ORIGIN: `http://app.localhost:${webPort}`,
      VITE_PUBLIC_LANDING_ORIGIN: `http://localhost:${webPort}`,
    },
    url: `http://127.0.0.1:${webPort}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
