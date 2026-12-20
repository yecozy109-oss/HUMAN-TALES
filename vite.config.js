import { defineConfig } from 'vite';

// base './' lets the built game be hosted from any path (static host, itch.io zip, subfolder).
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  build: { target: 'es2020', sourcemap: true },
});
