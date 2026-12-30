import { defineConfig } from 'vitest/config'

export default defineConfig({
  worker: { format: 'es' },
  // These load their .wasm relative to their own file, which pre-bundling breaks.
  optimizeDeps: {
    exclude: ['@jsquash/jpeg', '@jsquash/webp', '@jsquash/avif', '@jsquash/png', '@jsquash/resize', '@jsquash/oxipng'],
  },
  test: { setupFiles: ['./test/setup.ts'], testTimeout: 30_000 },
})
