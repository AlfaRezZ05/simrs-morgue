import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { satusehatProxyPlugin } from './server/satusehatProxy';

export default defineConfig({
  plugins: [react(), tailwindcss(), satusehatProxyPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
