import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// In development the Go server owns /api and Vite renders the UI. In production the Go server serves
// the build under /dash, so its asset paths have to be relative.
const { SPHERE_API: backend = "http://127.0.0.1:8800" } = loadEnv(
  "development",
  import.meta.dirname,
  "SPHERE_",
);

export default defineConfig({
  // The React Compiler memoizes components and hooks, so the code does not need useMemo or memo.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // What every page needs and only an update of the dependencies changes, so that a browser
              // keeps it when a new version of the app comes out.
              name: "vendor",
              test: /node_modules\/(react|react-dom|scheduler|react-router|sonner|tailwind-merge|@tanstack\/(query-core|react-query))\//,
            },
          ],
        },
      },
    },
  },
  server: { proxy: { "/api": backend } },
});
