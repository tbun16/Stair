import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  plugins: [react()],
  // Relative asset paths: the built app runs from any folder (office NAS, intranet, local file server).
  base: './',
  server: { fs: { allow: [repoRoot] } },
  // Internal tool: one bundle (React, YAML parser, validation, markdown) is fine.
  build: { chunkSizeWarningLimit: 800 },
});
