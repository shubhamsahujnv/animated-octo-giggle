import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset paths, so the build also works when served from a subpath.
  base: "./",
  plugins: [react()],
  build: {
    // three.js is the bulk of the bundle and the hero needs it on first paint,
    // so splitting it would only move the wait. The preloader covers it.
    chunkSizeWarningLimit: 900,
  },
});
