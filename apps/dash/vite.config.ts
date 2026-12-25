import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development the Go server owns /api and Vite renders the UI. In production the Go server serves
// the build under /dash, so its asset paths have to be relative.
const backend = process.env.SPHERE_API ?? "http://127.0.0.1:8800";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  build: { chunkSizeWarningLimit: 600 },
  server: { proxy: { "/api": backend } },
});
