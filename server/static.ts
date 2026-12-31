// Serves the built app, with the headers that keep it private and let the AI tools use several processor cores.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGzip } from 'node:zlib'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
}
const SMALLER = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.wasm', '.svg'])

export const APP_HEADERS = {
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
  'cross-origin-resource-policy': 'same-origin',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  // jsdelivr holds the language data for text recognition. Nothing else may be contacted, so files cannot leak.
  'content-security-policy': [
    "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data:", "media-src 'self' blob:", "worker-src 'self' blob:",
    "connect-src 'self' blob: data: https://cdn.jsdelivr.net", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
  ].join('; '),
}

/** For pasted HTML code. The page has the rest of its policy inside. This part makes it a stranger even if opened directly. */
const SANDBOX_POLICY = "sandbox allow-scripts; frame-ancestors 'self'"

/** Sends a file from root. Returns false if there is none. */
export async function sendFile(root: string, path: string, req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  let file: string
  try {
    file = resolve(root, `.${decodeURIComponent(path)}`)
  } catch {
    return false
  }
  if (file !== resolve(root) && !file.startsWith(resolve(root) + sep)) return false
  let info = await stat(file).catch(() => null)
  if (info?.isDirectory()) info = await stat((file = resolve(file, 'index.html'))).catch(() => null)
  if (!info?.isFile()) return false

  const ext = extname(file)
  const gzip = SMALLER.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding']))
  // Vite puts a fingerprint in these names, so their content never changes.
  const forever = /^\/(assets|models)\//.test(path) || (path === '/sandbox.html' && req.url!.includes('?v='))
  res.writeHead(200, {
    ...APP_HEADERS,
    ...(path === '/sandbox.html' && { 'content-security-policy': SANDBOX_POLICY }),
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': forever ? 'public, max-age=31536000, immutable' : 'no-cache',
    vary: 'accept-encoding',
    ...(gzip ? { 'content-encoding': 'gzip' } : { 'content-length': info.size }),
  })
  if (req.method === 'HEAD') {
    res.end()
    return true
  }
  await (gzip ? pipeline(createReadStream(file), createGzip(), res) : pipeline(createReadStream(file), res))
  return true
}
