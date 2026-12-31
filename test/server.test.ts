import { createServer, request, type Server } from 'node:http'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { isPublic, open } from '../server/fetch'
import { createApp } from '../server/index'
import { findInHtml } from '../server/media'
import { createProxy } from '../server/proxy'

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

const listen = (s: Server) => new Promise<number>((done) => s.listen(0, '127.0.0.1', () => done((s.address() as AddressInfo).port)))
interface Answer { status: number; body: string; headers: Record<string, unknown> }
const ask = (port: number, path: string, method = 'GET', body = '', headers: Record<string, string> = { 'sec-fetch-site': 'same-origin' }) =>
  new Promise<Answer>((done, fail) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, async (res) => {
      let text = ''
      for await (const c of res) text += c
      done({ status: res.statusCode!, body: text, headers: res.headers })
    })
    req.on('error', fail)
    req.end(body)
  })

describe('conversion', () => {
  let seen = ''
  let answer = 200
  const converter = createServer(async (req, res) => {
    seen = `${req.url} `
    for await (const c of req) seen += c
    res.writeHead(answer).end('%PDF')
  })
  let [port, off] = [0, 0]
  const servers: Server[] = [converter]
  beforeAll(async () => {
    const app = createApp({ converter: `http://127.0.0.1:${await listen(converter)}` })
    const none = createApp()
    servers.push(app, none)
    ;[port, off] = await Promise.all([listen(app), listen(none)])
  })
  afterAll(() => servers.forEach((s) => s.close()))

  it('passes files on without their names', async () => {
    const r = await ask(port, `/api/office?name=${encodeURIComponent('Salary of Asha.DOCX')}`, 'POST', 'words')
    expect([r.status, r.body, r.headers['content-type']]).toEqual([200, '%PDF', 'application/pdf'])
    expect(seen).toMatch(/libreoffice.*filename="file.docx".*words/s)
    expect(seen).not.toContain('Asha')
  })
  it('explains what went wrong', async () => {
    expect((await ask(port, '/api/office?name=a.exe', 'POST', 'x')).body).toContain('not a Word')
    expect((await ask(port, '/api/office?name=a.docx', 'POST')).body).toContain('empty')
    expect((await ask(port, '/api/page?url=file:///etc/passwd')).status).toBe(400)
    expect((await ask(off, '/api/office?name=a.docx', 'POST', 'x')).status).toBe(503)
    answer = 500
    expect((await ask(port, '/api/office?name=a.docx', 'POST', 'x')).body).toContain('could not be converted')
    answer = 200
  })
  it('refuses huge files, other sites and too many requests', async () => {
    const big = { 'sec-fetch-site': 'same-origin', 'content-length': '60000000' }
    expect(await ask(port, '/api/office?name=a.docx', 'POST', '', big).then((r) => r.status, () => 413)).toBe(413)
    expect((await ask(port, '/api/office?name=a.docx', 'POST', 'x', {})).status).toBe(403)
    const many = await Promise.all(Array.from({ length: 20 }, () => ask(port, '/api/page?url=https://example.com')))
    expect(many.some((r) => r.status === 429)).toBe(true)
  })
})

it('serves the app safely', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dgt-site-'))
  writeFileSync(join(root, 'index.html'), '<h1>hi</h1>')
  writeFileSync(join(root, '..', 'dgt-secret.txt'), 'secret')
  const app = createApp({ root })
  const port = await listen(app)
  const home = await ask(port, '/', 'GET', '', {})
  expect([home.status, home.body, home.headers['cross-origin-opener-policy']]).toEqual([200, '<h1>hi</h1>', 'same-origin'])
  for (const path of ['/../dgt-secret.txt', '/%2e%2e/dgt-secret.txt', '/..%2fdgt-secret.txt', '/..%5cdgt-secret.txt', '/%', '/none']) expect([path, (await ask(port, path)).status]).toEqual([path, 404])
  app.close()
})

it('the converter can only reach public websites', async () => {
  const site = createServer((_, res) => res.end('inside'))
  const [proxy, open_] = [createProxy(), createProxy({ allowPrivate: true })]
  const [to, strict, loose] = await Promise.all([site, proxy, open_].map(listen))
  const tunnel = (port: number, target: string) => new Promise<string>((done) => {
    const s = connect(port, '127.0.0.1', () => s.write(`CONNECT ${target} HTTP/1.1\r\nHost: x\r\n\r\n`))
    s.once('data', (d) => (done(String(d).split('\r\n')[0]), s.destroy()))
    s.once('close', () => done('closed'))
    s.on('error', () => done('closed'))
  })
  expect((await ask(loose, `http://127.0.0.1:${to}/`)).body).toBe('inside')
  expect(await tunnel(loose, `127.0.0.1:${to}`)).toContain('200')
  for (const url of [`http://127.0.0.1:${to}/`, 'http://127.0.0.1/', 'http://[::1]/', 'http://169.254.169.254/', '/']) expect([url, (await ask(strict, url)).status]).toEqual([url, 403])
  expect((await ask(strict, 'http://localhost/')).status).toBe(502)
  for (const t of ['127.0.0.1:443', '[::1]:443', '10.0.0.1:443', '8.8.8.8:25', `127.0.0.1:${to}`]) expect([t, await tunnel(strict, t)]).toEqual([t, 'HTTP/1.1 403 Forbidden'])
  expect(await tunnel(strict, 'localhost:443')).toBe('closed')
  for (const s of [site, proxy, open_]) s.close()
})

it('serves the page for pasted code as a stranger, and everything else with the full policy', async () => {
  const app = createApp({ root: 'public' }).listen(0, '127.0.0.1')
  await new Promise((r) => app.once('listening', r))
  const policy = async (path: string) => (await fetch(`http://127.0.0.1:${(app.address() as AddressInfo).port}${path}`)).headers.get('content-security-policy')
  for (const path of ['/sandbox.html', '/sandbox.html?v=1']) expect(await policy(path)).toBe("sandbox allow-scripts; frame-ancestors 'self'")
  for (const path of ['/icon.svg', '/%73andbox.html', '//sandbox.html']) expect((await policy(path)) ?? "script-src 'self'").toContain("script-src 'self'")
  app.close()
})

it('answers only to its own name in the installed app', async () => {
  const app = createApp({ localOnly: true, root: '.' })
  await new Promise<void>((done) => app.listen(0, '127.0.0.1', done))
  const { port } = app.address() as AddressInfo
  const status = (host: string) => new Promise((done) => request({ port, host: '127.0.0.1', path: '/package.json', headers: { host } }, (res) => { res.resume(); done(res.statusCode) }).end())
  expect([await status(`localhost:${port}`), await status(`127.0.0.1:${port}`), await status(`evil.example:${port}`), await status('localhost.evil.example')]).toEqual([200, 200, 404, 404])
  app.close()
})
