import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';
import { readBuildVersion } from './tools/build/build-version.ts';

export default defineConfig({
  base: process.env.PUBLISH_BASE_PATH ?? '/',
  plugins: [preact()],
  define: { __APP_VERSION__: JSON.stringify(readBuildVersion()) },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.{ts,tsx}'],
  },
});
