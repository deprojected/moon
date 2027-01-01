/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vite';

/**
 * GitHub Pages serves the app at https://deprojected.github.io/moon/, the build (and its preview) use that base path
 * the dev server keeps /
 * files in public/ are referenced through AssetUtil.url, which adds the base path
 */
const PAGES_BASE = '/moon/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [react()],
  build: {
    // three alone is ~700kB minified, a single bundle above the default warning limit is expected
    chunkSizeWarningLimit: 2000
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
}));
