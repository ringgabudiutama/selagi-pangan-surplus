import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Saat "npm run dev", permintaan /api diteruskan ke server.js (jalankan "npm run server" di terminal lain).
export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } },
  preview: { host: true, port: 4173 },
  build: { chunkSizeWarningLimit: 1500 },
});
