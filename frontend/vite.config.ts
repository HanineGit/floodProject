import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// En développement, /api est relayé vers le backend local (nginx du docker compose, port 80).
// En production, l'application compilée (dist/) est servie par nginx, qui relaie lui-même /api.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:80", changeOrigin: true },
      // images radar et emprises servies par nginx
      "/static": { target: "http://localhost:80", changeOrigin: true },
    },
  },
  build: { outDir: "dist", sourcemap: false, chunkSizeWarningLimit: 1200 },
  test: { environment: "jsdom", setupFiles: ["./src/test/setup.ts", "./src/test/maplibre.ts"], globals: false },
});
