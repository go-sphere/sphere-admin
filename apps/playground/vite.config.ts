import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  base: "./",
  build: { chunkSizeWarningLimit: 700 },
  // Beside the dashboard, which has Vite's usual port.
  server: { port: 5174 },
});
