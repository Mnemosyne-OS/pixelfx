import { fileURLToPath } from 'node:url';
import { defineConfig, type UserConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The pixelfx engine is plain JavaScript (src/core and src/fx, upstream). The
// app imports it under two names, typed by src/mnemo/engine/vendor.d.ts; these
// aliases point those names at the real files for Vite and the test runner.
const upstream = (p: string) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));

// Standard configuration for Mnemosyne OS Cartridges
export default defineConfig({
  plugins: [react()],
  base: './', // Vital for custom protocols (mnemo-plugin://)
  resolve: {
    alias: {
      'pixelfx/core': upstream('core/index.js'),
      'pixelfx/fx': upstream('fx/index.js'),
    },
  },
  server: {
    host: '127.0.0.1', // Forces IPv4 loopback binding for Electron compatibility
    port: 5256,        // Unique static port (apps/dev-ports.json)
    strictPort: true,  // Fails fast if port is already in use
    cors: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    // 244 effects are one registry imported whole: the bundle is big on purpose.
    chunkSizeWarningLimit: 2000
  },
  // Read straight from the Vite config, which keeps the cartridge free of an
  // import of the test runner's own config module it cannot resolve.
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/mnemo/test-setup.ts'],
    // {ts,tsx}: a rendering test written in a .tsx must be collected too.
    include: ['src/mnemo/**/*.test.{ts,tsx}']
  }
} as UserConfig & { test: Record<string, unknown> });
