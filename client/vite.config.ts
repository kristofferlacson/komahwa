import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const shared = fileURLToPath(new URL('../shared', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': shared,
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    // The contract file lives one level up, beside the server.
    fs: { allow: ['.', shared] },
    // Same-origin API in development, so the session cookie needs no CORS setup.
    proxy: {
      '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false },
    },
  },
  // `npm start` serves the built app at the same address as development, API proxy included.
  preview: { port: 5173 },
});
