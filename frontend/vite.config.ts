/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The virtual lab is its own app with its own dev server (services/lab, port 5174).
// Two programs cannot listen on one port, so this server passes /lab-app through to
// it: the lab then opens on this address as well. Start the lab with that base path:
//   pnpm dev:web --base /lab-app/
const LAB_DEV_SERVER = process.env.LAB_DEV_SERVER ?? "http://localhost:5174";

// The integrated web app for all four components (J26-SE-364).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The whole project keeps one .env, in its root folder. Only the VITE_* names in it
  // reach the browser, so no secret may ever get a VITE_ name.
  envDir: "..",
  // "@/..." means "src/...", so imports do not turn into ../../..
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // 5180 is an origin every backend's CORS_ORIGINS must allow. strictPort: fail loudly
  // instead of drifting to another port, which would break CORS.
  server: {
    port: 5180,
    strictPort: true,
    proxy: { "/lab-app": { target: LAB_DEV_SERVER, ws: true } },
    // shared/contracts/topics.json lives outside this folder.
    fs: { allow: [".."] },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
    css: true,
  },
});
