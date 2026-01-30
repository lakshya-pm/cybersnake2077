import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Expose to all IPs
    strictPort: true,
  },
  build: {
    target: 'esnext', // Ensure modern JS features work
  }
});