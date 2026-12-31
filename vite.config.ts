import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Its address changes with its content, so the browser may keep it for good.
  define: { SANDBOX_URL: JSON.stringify(`/sandbox.html?v=${createHash('sha256').update(readFileSync('public/sandbox.html')).digest('hex').slice(0, 12)}`) },
  plugins: [{
    name: 'list-files', // src/ui/offline.ts saves these on the device
    generateBundle: { order: 'post', handler(_, bundle) {
      const size = (f: (typeof bundle)[string]) => Buffer.byteLength(f.type === 'chunk' ? f.code : f.source)
      this.emitFile({ type: 'asset', fileName: 'files.json', source: JSON.stringify(Object.fromEntries(Object.values(bundle).filter((f) => f.fileName.startsWith('assets/')).map((f) => [`/${f.fileName}`, size(f)]))) })
    } },
  }],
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
