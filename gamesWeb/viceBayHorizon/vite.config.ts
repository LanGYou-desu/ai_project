import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: true
  },
  build: {
    target: 'es2022',
    // Three.js is shared by the scene and controls. Keeping it in its own
    // cacheable chunk makes subsequent UI changes download much less code.
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});
