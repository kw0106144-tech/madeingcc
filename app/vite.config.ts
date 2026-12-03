import { defineConfig } from "vite";

// Static build: relative asset paths so dist/ can be served from any folder or host.
export default defineConfig({
  base: "./",
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 800,
    assetsInlineLimit: 0,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
