import { defineConfig } from "vite";

export default defineConfig({
  server: {
    // Native macOS file events can be unavailable in restricted sessions.
    watch:
      process.platform === "darwin" ? { usePolling: true, interval: 500 } : {},
  },
});
