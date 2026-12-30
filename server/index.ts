// The only part of the toolkit that needs a server. Run it with: npm run server
import { createServer, type Server, type ServerResponse } from 'node:http'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import { type FetchOptions, LinkError, open } from './fetch.ts'
import { findMedia, typeOf } from './media.ts'

const MAX_BYTES = 500_000_000
const PER_MINUTE = 120

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  res.end(JSON.stringify(body))
}

export function createApp(options: FetchOptions = {}): Server {
  // ponytail: counts live in this one process, and behind a proxy every visitor shares its address; use the host's rate limiting when deploying
  const hits = new Map<string, number>()
  setInterval(() => hits.clear(), 60_000).unref()

  return createServer(async (req, res) => {
    const stop = new AbortController()
    res.on('close', () => stop.abort())
    try {
      const { pathname, searchParams } = new URL(req.url ?? '/', 'http://localhost')
      if (req.method !== 'GET' || !['/api/find', '/api/file'].includes(pathname)) throw new LinkError('Not found', 404)
      // Browsers always send this, so other websites cannot use us as their free download service.
      if (req.headers['sec-fetch-site'] !== 'same-origin') throw new LinkError('This only works from the toolkit itself.', 403)
      const visitor = req.socket.remoteAddress ?? ''
      hits.set(visitor, (hits.get(visitor) ?? 0) + 1)
      if (hits.get(visitor)! > PER_MINUTE) throw new LinkError('Too many downloads at once. Wait a minute and try again.', 429)

      const link = searchParams.get('url') ?? ''
      if (pathname === '/api/find') return json(res, 200, await findMedia(link, { ...options, signal: stop.signal }))

      const { url, response } = await open(link, { ...options, signal: stop.signal })
      const type = response.headers['content-type']
      const length = Number(response.headers['content-length'] ?? 0)
      if (!typeOf(type, url) || length > MAX_BYTES) {
        response.destroy()
        throw new LinkError(length > MAX_BYTES ? 'That file is larger than 500 MB.' : 'That link is not an image, sound, video or PDF.')
      }
      res.writeHead(200, {
        'content-type': type ?? 'application/octet-stream',
        ...(length && { 'content-length': length }),
        // Never let a fetched file run as a page of ours.
        'content-disposition': 'attachment',
        'content-security-policy': "sandbox; default-src 'none'",
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-store',
      })
      let sent = 0
      const limit = new Transform({
        transform(chunk, _encoding, done) {
          sent += chunk.length
          done(sent > MAX_BYTES ? new Error('too large') : null, chunk)
        },
      })
      await pipeline(response, limit, res)
    } catch (e) {
      if (res.headersSent || res.destroyed) return void res.destroy()
      if (!(e instanceof LinkError)) console.error(e)
      json(res, e instanceof LinkError ? e.status : 500, { error: e instanceof LinkError ? e.message : 'Something went wrong.' })
    }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT ?? 8787)
  createApp().listen(port, () => console.log(`Listening on http://localhost:${port}`))
}
