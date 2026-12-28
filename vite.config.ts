import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';
import { SLOW_TEST_TIMEOUT_MS } from './src/test/slow-test.ts';
import { readBuildVersion } from './tools/build/build-version.ts';

export default defineConfig({
  base: process.env.PUBLISH_BASE_PATH ?? '/',
  plugins: [preact()],
  define: { __APP_VERSION__: JSON.stringify(readBuildVersion()) },
  test: {
    environment: 'jsdom',
    testTimeout: SLOW_TEST_TIMEOUT_MS,
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.{ts,tsx}'],
  },
});
