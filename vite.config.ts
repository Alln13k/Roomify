import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { version } from "./package.json";
export default defineConfig({
  root: "frontend",
  plugins: [react()],
  envPrefix: ["VITE_", "TAURI_ENV_PLATFORM"],
  define: { __VERSION__: JSON.stringify(version) },
  server: { port: 1420, strictPort: true },
  build: { outDir: "../dist", emptyOutDir: true },
  // Avoid CPU contention across independent jsdom suites. Keep all test deadlines.
  test: { environment: "jsdom", fileParallelism: false },
});
