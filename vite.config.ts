import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/three/')) return 'vendor-three';
          if (
            id.includes('@react-three/') ||
            id.includes('postprocessing') ||
            id.includes('three-stdlib')
          ) {
            return 'vendor-r3f';
          }
          if (id.includes('gsap') || id.includes('lucide-react')) return 'vendor-ui';
          if (id.includes('react')) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
});
