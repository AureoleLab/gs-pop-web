import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@/app': fileURLToPath(new URL('./src/app', import.meta.url)),
      '@/scene': fileURLToPath(new URL('./src/scene', import.meta.url)),
      '@/pop': fileURLToPath(new URL('./src/pop', import.meta.url)),
      '@/interaction': fileURLToPath(new URL('./src/interaction', import.meta.url)),
      '@/assets': fileURLToPath(new URL('./src/assets', import.meta.url)),
      '@/diagnostics': fileURLToPath(new URL('./src/diagnostics', import.meta.url)),
    },
  },
});
