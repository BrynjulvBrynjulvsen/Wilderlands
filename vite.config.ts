import { defineConfig } from "vite";

export default defineConfig({
  build:
    process.env.HEX_STUDY === "1"
      ? { rollupOptions: { input: ["index.html", "art/hex-walk/index.html"] } }
      : undefined,
  server: {
    // Native macOS file events can be unavailable in restricted sessions.
    watch:
      process.platform === "darwin" ? { usePolling: true, interval: 500 } : {},
  },
});
