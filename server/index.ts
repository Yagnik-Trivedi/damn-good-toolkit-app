// Serves the app and the few tools that a browser cannot do alone. Run it with: npm run server
import { createServer, type Server, type ServerResponse } from 'node:http'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import { officeToPdf, pageToPdf, readBody } from './convert.ts'
import { type FetchOptions, LinkError, open } from './fetch.ts'
import { findMedia, typeOf } from './media.ts'
import { createProxy } from './proxy.ts'
import { sendFile } from './static.ts'

const MAX_BYTES = 500_000_000
const PER_MINUTE = 120
/** Converting is heavy, so each one counts as several requests. */
const CONVERSION_COST = 8

export interface AppOptions extends FetchOptions {
  /** Address of the Gotenberg container. Office and web page conversion are off without it. */
  converter?: string
  /** Folder of the built app. */
  root?: string
  /** Set only behind a proxy of your own. Otherwise visitors could pretend to be someone else. */
  trustProxy?: boolean
  /** Answer only to this computer's own name, so a website cannot point its own address at us. */
  localOnly?: boolean
}

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  res.end(JSON.stringify(body))
}

export function createApp(options: AppOptions = {}): Server {
  // ponytail: counts live in this one process; use a shared store if there are ever several
  const hits = new Map<string, number>()
  setInterval(() => hits.clear(), 60_000).unref()

  return createServer(async (req, res) => {
    const stop = new AbortController()
    res.on('close', () => stop.abort())
    try {
      if (options.localOnly && !/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host ?? '')) throw new LinkError('Not found', 404)
      const { pathname, searchParams } = new URL(req.url ?? '/', 'http://localhost')
      if (!pathname.startsWith('/api/')) {
        if (['GET', 'HEAD'].includes(req.method!) && options.root && (await sendFile(options.root, pathname, req, res))) return
        throw new LinkError('Not found', 404)
      }
      const route = `${req.method} ${pathname.slice(5)}`
      if (!['GET find', 'GET file', 'GET page', 'POST office'].includes(route)) throw new LinkError('Not found', 404)
      // Browsers always send this, so other websites cannot use us as their free download service.
      if (req.headers['sec-fetch-site'] !== 'same-origin') throw new LinkError('This only works from the toolkit itself.', 403)
      const visitor = (options.trustProxy && String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)?.trim()) || (req.socket.remoteAddress ?? '')
      hits.set(visitor, (hits.get(visitor) ?? 0) + (/page|office/.test(route) ? CONVERSION_COST : 1))
      if (hits.get(visitor)! > PER_MINUTE) throw new LinkError('Too many requests at once. Wait a minute and try again.', 429)

      const link = searchParams.get('url') ?? ''
      if (route === 'POST office' || route === 'GET page') {
        const pdf = route === 'GET page'
          ? await pageToPdf(options.converter, link, stop.signal)
          : await officeToPdf(options.converter, searchParams.get('name') ?? '', await readBody(req), stop.signal)
        res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': pdf.length, 'content-disposition': 'attachment', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
        return res.end(pdf)
      }
      if (route === 'GET find') return json(res, 200, await findMedia(link, { ...options, signal: stop.signal }))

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
      if (!req.complete) res.setHeader('connection', 'close') // the rest of a refused upload is not wanted
      json(res, e instanceof LinkError ? e.status : 500, { error: e instanceof LinkError ? e.message : 'Something went wrong.' })
    }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT ?? 8787)
  // Only this computer can connect, unless HOST says otherwise.
  const { CONVERTER_URL: converter, PROXY_PORT, TRUST_PROXY, HOST = '127.0.0.1' } = process.env
  createApp({ converter, root: 'dist', trustProxy: TRUST_PROXY === '1' }).listen(port, HOST, () => console.log(`Listening on http://localhost:${port}`))
  if (PROXY_PORT) createProxy().listen(Number(PROXY_PORT))
  // Containers stop with this signal, and Node ignores it when it is process 1.
  process.on('SIGTERM', () => process.exit())
}
