// Runs test/browser.html in headless Chrome or Edge. Set CHROME to use another browser,
// or PAGE to check a page that is already being served, such as a production build.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { createServer } from 'vite'

const browser = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p))
if (!browser) throw new Error('Chrome was not found. Set the CHROME environment variable to its path.')

const server = process.env.PAGE ? null : await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
await server?.listen()
const page = process.env.PAGE ?? `http://127.0.0.1:${server.httpServer.address().port}/test/browser.html`
const profile = mkdtempSync(join(tmpdir(), 'dgt-'))
const chrome = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', page], { stdio: 'ignore' })
const logs = []
let text = ''
try {
  const until = async (fn) => {
    for (const end = Date.now() + 60_000; Date.now() < end; await sleep(200)) {
      const value = await fn().catch(() => undefined)
      if (value) return value
    }
    throw new Error(`Timed out. ${text}\n${logs.join('\n')}`)
  }
  const port = await until(async () => readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0])
  const target = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.url === page))
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }))
  let id = 0
  const waiting = new Map()
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) waiting.get(m.id)?.(m.result)
    else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map((a) => a.description ?? a.value).join(' '))
  }
  const send = (method, params = {}) => new Promise((resolve) => (waiting.set(++id, resolve), socket.send(JSON.stringify({ id, method, params }))))
  await send('Runtime.enable')
  await until(async () => {
    text = (await send('Runtime.evaluate', { expression: 'document.querySelector("#out")?.textContent' })).result.value ?? ''
    return /^done/m.test(text)
  })
} finally {
  chrome.kill()
  await server?.close()
  await sleep(500)
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
console.log(text)
if (!text.includes('done 0 failed')) {
  console.log(logs.join('\n'))
  process.exit(1)
}
