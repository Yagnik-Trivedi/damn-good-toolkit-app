// The page converter has no internet of its own. This is its only way out, and it leads to public websites only.
import http, { createServer, type Server } from 'node:http'
import { connect, isIP } from 'node:net'
import { type FetchOptions, guardedLookup, isPublic } from './fetch.ts'

export function createProxy({ allowPrivate }: FetchOptions = {}): Server {
  const allowed = (host: string) => allowPrivate || !isIP(host) || isPublic(host)
  const bare = (host: string) => host.replace(/^\[|\]$/g, '')

  const server = createServer((req, res) => {
    const url = URL.canParse(req.url ?? '') ? new URL(req.url!) : null
    if (url?.protocol !== 'http:' || (url.port && !allowPrivate) || !allowed(bare(url.hostname))) return void res.writeHead(403).end()
    const { 'proxy-connection': _, ...headers } = req.headers
    const out = http.request(url, { method: req.method, headers: { ...headers, host: url.host }, lookup: guardedLookup(allowPrivate), timeout: 20_000 }, (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers)
      answer.pipe(res)
      answer.on('error', () => res.destroy())
    })
    out.on('timeout', () => out.destroy())
    out.on('error', () => (res.headersSent ? res.destroy() : res.writeHead(502).end()))
    res.on('close', () => out.destroy())
    req.pipe(out)
  })

  server.on('connect', (req, client, head) => {
    client.on('error', () => client.destroy())
    const url = URL.canParse(`http://${req.url}`) ? new URL(`http://${req.url}`) : null
    const port = Number(/:(\d+)$/.exec(req.url ?? '')?.[1])
    if (!url || (port !== 443 && !allowPrivate) || !allowed(bare(url.hostname))) return void client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    const site = connect({ host: bare(url.hostname), port, lookup: guardedLookup(allowPrivate) }, () => {
      client.write('HTTP/1.1 200 OK\r\n\r\n')
      site.write(head)
      site.pipe(client).pipe(site)
    })
    site.setTimeout(30_000, () => site.destroy())
    site.on('error', () => client.destroy())
    site.on('close', () => client.destroy())
    client.on('close', () => site.destroy())
  })
  return server
}
