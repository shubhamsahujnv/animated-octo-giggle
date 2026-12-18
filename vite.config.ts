import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is the bulk of the bundle and the hero needs it on first paint,
    // so splitting it would only move the wait. The preloader covers it.
    chunkSizeWarningLimit: 900,
  },
});
