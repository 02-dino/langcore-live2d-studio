import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { petBridgePlugin } from './server/petBridgePlugin';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), petBridgePlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
