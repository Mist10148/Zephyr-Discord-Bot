/// <reference types="vitest/config" />
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Tests live in test/ rather than src/ on purpose: the build (`tsc -b`), the
// lint (`eslint src`) and the PWA bundle all scope themselves to src, so keeping
// specs out of it means adding a test runner costs those pipelines nothing. Vitest
// transforms the specs with esbuild via the react plugin, so no extra tsconfig is
// needed.
export default defineConfig({
  plugins: [react()],
  // The service worker module only exists in a real build.
  resolve: { alias: { 'virtual:pwa-register': fileURLToPath(new URL('./test/pwa-register.ts', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.{ts,tsx}'],
  },
})
