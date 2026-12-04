import { defineConfig } from "vite";

// Static build. Relative asset paths by default (dist/ works from any folder); the production site serves the app under /explore/
// (the 3D room is the homepage), so its build sets VITE_BASE=/explore/ (scripts/build-site.sh at the repository root).
export default defineConfig({
  base: process.env.VITE_BASE || "./",
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 800,
    assetsInlineLimit: 0,
    sourcemap: false,   // no source in production (security/harden.mjs also deletes any *.map)
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
