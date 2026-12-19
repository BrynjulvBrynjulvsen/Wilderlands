import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  use: {
    channel: process.env.PW_CHANNEL || undefined,
    baseURL: "http://127.0.0.1:4186",
    viewport: { width: 1284, height: 820 },
    deviceScaleFactor: 2,
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4186 --strictPort",
    port: 4186,
  },
});
