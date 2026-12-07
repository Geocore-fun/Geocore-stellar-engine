import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5180,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      // The shared sky generator (packages/stellar-sky), which the Geocore site vendors to rebuild sky codes.
      '@sky': path.resolve(__dirname, 'packages/stellar-sky/src'),
    },
  },
  assetsInclude: ['**/*.glsl'],
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'packages/*/src/**/*.test.ts'],
  },
});
