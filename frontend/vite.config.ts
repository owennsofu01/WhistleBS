import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@/…` keeps imports stable when a file moves between feature folders.
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    /**
     * Calls go to /api on the dev origin and are proxied to the backend, so the
     * browser treats them as same-origin. That means SameSite=Strict cookies
     * (the refresh token) behave in development exactly as they do in
     * production behind nginx.
     */
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: false,
      },
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        // Charts are only reached on two admin screens; keeping recharts out of
        // the entry chunk keeps the public report form fast to load.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
});
