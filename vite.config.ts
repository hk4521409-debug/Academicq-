import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],

    // ✅ REMOVED: `define: { 'process.env.GEMINI_API_KEY': ... }`
    // Never expose secret API keys via Vite's `define` — they get inlined
    // into the client bundle and are visible to anyone in DevTools.
    // The GEMINI_API_KEY must only be read server-side (in your Express server).

    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',

      // ✅ ADDED: Proxy /api requests to your Express backend during development.
      // Your Express server reads GEMINI_API_KEY from .env and calls Gemini safely.
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
  };
});