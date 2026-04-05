import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  esbuild: {
    loader:  'jsx',
    include: /src\/.*\.[jt]sx?$/,
    exclude: [],
  },

  optimizeDeps: {
    esbuildOptions: {
      loader: { '.js': 'jsx' },
    },
  },

  server: {
    port: 3000,
    open: true,
    // *** DO NOT add COOP / COEP headers here ***
    // 'Cross-Origin-Embedder-Policy: require-corp' blocks MediaPipe CDN
    // WASM files (jsdelivr.net does not set CORP headers).
    // Result: window.FaceMesh = undefined → face-absent fires every frame.
  },

  build: {
    outDir:    'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react:   ['react', 'react-dom'],
          chartjs: ['chart.js'],
        },
      },
    },
  },
});
