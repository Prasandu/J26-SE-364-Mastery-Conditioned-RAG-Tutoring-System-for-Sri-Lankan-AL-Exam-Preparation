import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// The whole project keeps one .env, in its root folder. The main web app owns the plain VITE_*
// names there, so the lab's are written LAB_VITE_* and are handed to Vite here without the LAB_.
const PROJECT_ROOT = fileURLToPath(new URL('../../../..', import.meta.url));
const LAB_PREFIX = 'LAB_';

function readLabEnv(mode: string): void {
  const labEnv = loadEnv(mode, PROJECT_ROOT, `${LAB_PREFIX}VITE_`);
  for (const [name, value] of Object.entries(labEnv)) {
    // A value already in the environment wins over the file.
    process.env[name.slice(LAB_PREFIX.length)] ??= value;
  }
}

export default defineConfig(({ mode }) => {
  readLabEnv(mode);
  return {
    plugins: [react()],
    // No .env file is read from the lab's own folders: only the values set above reach the browser.
    envDir: false,
    // 5174: the integrated web app (frontend/) uses 5173 and links here from /lab.
    server: { port: 5174, strictPort: true },
    // M1 technical debt: the lazily loaded 3D chunk (~0.9 MB minified, mostly three.js) and the
    // main bundle exceed Vite's 500 kB default. No bundle analysis has been done yet; see
    // docs/STATUS.md.
    build: { chunkSizeWarningLimit: 1000 },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test-setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      // Full-page jsdom flows are slow only when the whole suite runs in parallel.
      testTimeout: 15_000,
    },
  };
});
