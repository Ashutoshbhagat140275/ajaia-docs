import { defineConfig } from "@playwright/test";

/** Runs on its own ports so it never clashes with a running `npm run dev`. Uses the installed Edge or Chrome (no download). */
const env = { WEB_PORT: "5190", API_PORT: "3091", WS_PORT: "3092", DB_PORT: "4597", TABLE_PREFIX: "e2e-" };

/** Set PW_BASE_URL to smoke-test a deployed site instead (no local servers are started). */
const live = process.env.PW_BASE_URL;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: live ?? `http://localhost:${env.WEB_PORT}`,
    channel: process.env.PW_CHANNEL ?? "msedge",
    viewport: { width: 1280, height: 900 },
  },
  webServer: live
    ? undefined
    : {
        command: "npx tsx scripts/dev.ts",
        url: `http://localhost:${env.WEB_PORT}`,
        env,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
