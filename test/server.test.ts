import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { isPublic, open } from '../server/fetch'
import { createApp } from '../server/index'
import { findInHtml } from '../server/media'

describe('address checks', () => {
  it('allows public addresses only', () => {
    for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700::1111']) expect([ip, isPublic(ip)]).toEqual([ip, true])
    for (const ip of [
      '127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '255.255.255.255', '224.0.0.1',
      '::1', '::', '::ffff:127.0.0.1', '::ffff:7f00:1', 'fe80::1', 'fd00::1', '64:ff9b::7f00:1', '2002:7f00:1::', 'junk',
    ]) expect([ip, isPublic(ip)]).toEqual([ip, false])
  })
  it('refuses every way of writing a private link', async () => {
    for (const link of ['http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://localhost/', 'http://example.com:22/', 'file:///etc/passwd', 'nope'])
      await expect(open(link), link).rejects.toThrow(/public|http or https|look like a link/)
  })
})

it('finds media on a page', () => {
  const html = `<base href="/files/"><meta property="og:image" content="https://cdn.test/a?x=1&amp;y=2"><meta property="og:video" content="https://site.test/player">
    <img src="s.png" srcset="m.png 500w, l.png 1000w"><video src="clip.mp4" poster="p.jpg"></video><a href="song.mp3">x</a><a href="page.html">x</a>
    <script>"<img src='no.png'>"</script><!-- <img src="no.png"> --><img src="data:image/png;base64,AA"><audio><source src="t" type="audio/ogg"></audio>`
  expect(findInHtml(html, new URL('https://site.test/post/1')).map((m) => `${m.type} ${m.url}`)).toEqual([
    'image https://cdn.test/a?x=1&y=2', 'image https://site.test/files/l.png', 'video https://site.test/files/clip.mp4', 'image https://site.test/files/p.jpg',
    'audio https://site.test/files/song.mp3', 'audio https://site.test/files/t',
  ])
})

describe('server', () => {
  const site = createServer((req, res) => {
    if (req.url === '/moved') return void res.writeHead(302, { location: '/a.png' }).end()
    if (req.url === '/loop') return void res.writeHead(302, { location: '/loop' }).end()
    if (req.url === '/a.png') return void res.writeHead(200, { 'content-type': 'image/png' }).end('PNGDATA')
    if (req.url === '/page') return void res.writeHead(200, { 'content-type': 'text/html' }).end('<img src="/a.png">')
    if (req.url === '/plain') return void res.writeHead(200, { 'content-type': 'text/html' }).end('<p>hi</p>')
    res.writeHead(404).end()
  })
  const app = createApp({ allowPrivate: true })
  const strict = createApp()
  const start = (s: Server) => new Promise<string>((done) => s.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)))
  let [from, to, safe] = ['', '', '']
  beforeAll(async () => void ([from, to, safe] = await Promise.all([site, app, strict].map(start))))
  afterAll(() => [site, app, strict].forEach((s) => s.close()))
  // fetch() will not let us set this header, which is exactly why the server can trust it.
  const get = async (base: string, path: string, link: string, origin = 'same-origin') => {
    const { request } = await import('node:http')
    return new Promise<{ status: number; body: string; headers: Record<string, unknown> }>((done) =>
      request(`${base}/api/${path}?url=${encodeURIComponent(link)}`, { headers: { 'sec-fetch-site': origin } }, async (res) => {
        let body = ''
        for await (const c of res) body += c
        done({ status: res.statusCode!, body, headers: res.headers })
      }).end())
  }

  it('lists and saves files, following redirects', async () => {
    expect(JSON.parse((await get(to, 'find', `${from}/page`)).body)).toEqual([{ url: `${from}/a.png`, type: 'image' }])
    expect(JSON.parse((await get(to, 'find', `${from}/moved`)).body)).toEqual([{ url: `${from}/a.png`, type: 'image' }])
    const file = await get(to, 'file', `${from}/a.png`)
    expect([file.status, file.body, file.headers['content-disposition']]).toEqual([200, 'PNGDATA', 'attachment'])
  })
  it('explains what went wrong', async () => {
    expect((await get(to, 'find', `${from}/plain`)).body).toContain('No files to save')
    expect((await get(to, 'find', `${from}/none`)).body).toContain('Nothing was found')
    expect((await get(to, 'find', `${from}/loop`)).body).toContain('too many times')
    expect((await get(to, 'file', `${from}/page`)).status).toBe(400)
  })
  it('refuses other websites and private addresses', async () => {
    expect((await get(to, 'file', `${from}/a.png`, 'cross-site')).status).toBe(403)
    expect((await get(safe, 'file', `${from}/a.png`)).body).toContain('public website')
  })
})
