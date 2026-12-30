import { defineConfig } from 'vitest/config'

export default defineConfig({
  server: {
    proxy: { '/api': 'http://localhost:8787' },
    // Lets the AI tools use several processor cores. server/static.ts does the same for the real site.
    headers: { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' },
  },
  worker: { format: 'es' },
  // These load their .wasm relative to their own file, which pre-bundling breaks.
  optimizeDeps: {
    exclude: ['@jsquash/jpeg', '@jsquash/webp', '@jsquash/avif', '@jsquash/png', '@jsquash/resize', '@jsquash/oxipng', 'onnxruntime-web'],
  },
  test: { setupFiles: ['./test/setup.ts'], testTimeout: 30_000, isolate: false },
})
