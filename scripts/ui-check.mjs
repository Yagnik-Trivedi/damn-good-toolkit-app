// Drives the built interface in headless Chrome, behind our own server so its security policy applies.
// Run "npm run build" first. SITE=http://localhost:5173/ checks another server. SHOTS=folder also saves a picture of every scenario.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { PDFDocument } from 'pdf-lib'
import { createApp } from '../server/index.ts'

const browser = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p))
if (!browser) throw new Error('Chrome was not found. Set the CHROME environment variable to its path.')
if (!existsSync('dist/index.html')) throw new Error('Run "npm run build" first.')

const doc = await PDFDocument.create()
for (const word of ['First', 'Second', 'Third']) doc.addPage([400, 600]).drawText(`${word} page`, { x: 40, y: 500, size: 36 })
const plainPdf = await doc.saveAsBase64()
const form = await PDFDocument.create()
form.getForm().createTextField('Full name').addToPage(form.addPage([400, 600]), { x: 40, y: 500, width: 200, height: 24 })
const formPdf = await form.saveAsBase64()

/** Runs inside the page. */
const helpers = `
  const $ = (s) => document.querySelector(s), wait = async (fn, what = String(fn), ms = 12000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50))) { const v = await fn(); if (v) return v } throw Error('Timed out: ' + what + ' | ' + $('main').innerText.slice(0, 300)) }
  const say = (ok, why) => { if (!ok) throw Error(why) }
  const button = (text) => [...document.querySelectorAll('button, a')].filter((b) => b.offsetParent || b.closest('dialog')).find((b) => b.textContent.trim().startsWith(text) || b.getAttribute('aria-label') === text)
  const click = async (text) => (await wait(() => { const b = button(text); return b && !b.disabled && b }, 'button ' + text)).click()
  const pdf = (b64, name) => new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type: 'application/pdf' })
  const paint = async (name = 'photo.png') => { const c = new OffscreenCanvas(640, 480), g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 640, 480); g.fillStyle = '#fd6'; g.fillRect(200, 120, 240, 240); return new File([await c.convertToBlob()], name, { type: 'image/png' }) }
  const give = (...files) => { const d = new DataTransfer(); files.forEach((f) => d.items.add(f)); dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, cancelable: true })) }
  const tool = async (id, ...files) => { const old = $('#main').firstChild; location.hash = '#/tool/' + id; await wait(() => $('#main').firstChild !== old, 'page change'); button('Clear all')?.click(); give(...files); await wait(() => $('.toolbar'), 'files added') }
  const saved = []; HTMLAnchorElement.prototype.click = function () { if (this.download) saved.push(fetch(this.href).then(async (r) => new File([await r.blob()], this.download))); else this.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })) }
  const finish = async () => { $('.run .main').click(); await wait(() => $('.stamp:not([hidden])') || $('.job.bad'), 'finished', 25000); say(!$('.job.bad'), 'failed: ' + $('.job.bad')?.innerText); $('.run .main').click(); return (await wait(() => saved.at(-1), 'download')) }
  const size = async (f) => { const b = await createImageBitmap(f); return b.width + 'x' + b.height }
  const pull = (el, x, y, dx, dy) => { const at = (type, a, b) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, clientX: a, clientY: b })); el.setPointerCapture = () => {}; at('pointerdown', x, y); for (let i = 1; i <= 8; i++) at('pointermove', x + dx * i / 8, y + dy * i / 8); at('pointerup', x + dx, y + dy) }
  const PDF = ${JSON.stringify(plainPdf)}, FORM = ${JSON.stringify(formPdf)}
  await wait(() => $('.top .brand'), 'app started')
`
// These run in a window the size of a small phone, with a status bar.
const phones = ['phone held sideways', 'settings in front', 'scrolling over a slider', 'phone menu', 'back asks first', 'what changed']
const scenarios = {
  'settings in front': `await tool('border', await paint()); const img = () => $('.cmp .clip img'), ready = () => wait(() => /^(This is how|Result|Slide)/.test($('.under .grow').textContent), 'preview'); await ready(); say(img().naturalWidth === 688, 'width ' + img().naturalWidth); const box = $('.options'); say(box.checkVisibility() && box.getBoundingClientRect().top < innerHeight, 'settings are hidden'); say($('.work').getBoundingClientRect().top < box.getBoundingClientRect().top && box.getBoundingClientRect().bottom < $('.files').getBoundingClientRect().top, 'order'); const was = img().src, pick = box.querySelector('select'); pick.value = 'instant'; pick.dispatchEvent(new Event('change', { bubbles: true })); await ready(); say(img().src !== was && img().naturalHeight === 600, 'height ' + img().naturalHeight); scrollTo(0, 500); await new Promise((r) => setTimeout(r, 200)); say($('.stage').getBoundingClientRect().top > 60, 'preview scrolled away'); await click('Show original'); say(img().checkVisibility() === false, 'original'); say(document.documentElement.scrollWidth <= innerWidth, 'too wide'); return 'ok'`,
  'previews of pictures': `const a = await paint('a.png'), b = await paint('b.png'), bad = []; for (const id of PICS) { await tool(id, a, b); const t = document.querySelector('.options input[type=text]:not([type=color]):not([maxlength])'); if (id === 'watermark-image') { say(/^Fill in/.test($('.under .grow').textContent), 'asks for text'); t.value = 'Hello'; t.dispatchEvent(new Event('input', { bubbles: true })) } await wait(() => !/^(Updating|Fill|$)/.test($('.under .grow').textContent), id); if (!/^(This is how|Result|Slide)/.test($('.under .grow').textContent)) bad.push(id + ': ' + $('.under .grow').textContent) } say(!bad.length, bad.join(' | ')); return PICS.length + ' tools'`.replaceAll('PICS', JSON.stringify(['convert', 'compress', 'resize', 'crop-ratio', 'rotate', 'flip', 'tilt', 'trim', 'color-to-transparent', 'fill-background', 'adjust', 'grayscale', 'threshold', 'sepia', 'invert', 'duotone', 'posterize', 'vignette', 'blur', 'sharpen', 'opacity', 'border', 'round-corners', 'fit-square', 'watermark-image', 'collage', 'stitch', 'gif-maker', 'passport-photo', 'image-to-svg'])),
  'previews of documents': `const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#a00"/></svg>'], 'a.svg', { type: 'image/svg+xml' }), bad = []; for (const id of DOCS) { await tool(id, /svg/.test(id) ? svg : pdf(PDF, 'a.pdf')); const t = document.querySelector('.options input[type=text]:not([placeholder*="1-3"])'); if (t && !t.value) { t.value = 'Hello'; t.dispatchEvent(new Event('input', { bubbles: true })) } await wait(() => !/^(Updating|Fill|Enter|$)/.test($('.under .grow').textContent), id); if (!/^(This is how|Result|Slide)/.test($('.under .grow').textContent)) bad.push(id + ': ' + $('.under .grow').textContent) } say(!bad.length, bad.join(' | ')); return DOCS.length + ' tools'`.replaceAll('DOCS', JSON.stringify(['pages-per-sheet', 'page-numbers', 'header-footer', 'watermark-pdf', 'crop-pdf', 'page-size', 'compress-pdf', 'grayscale-pdf', 'svg-to-image', 'svg-recolor'])),
  'phone held sideways': `await tool('border', await paint()); const r = (s) => $(s).getBoundingClientRect(); say(button('Menu')?.checkVisibility(), 'laptop header'); for (const b of document.querySelectorAll('.top .btn')) if (b.checkVisibility()) say(b.getBoundingClientRect().right <= innerWidth, 'header too wide'); say(r('.options').top >= r('.work').bottom && r('.options').width > innerWidth * 0.8, 'settings squeezed'); return innerWidth + 'x' + innerHeight`,
  'sidebar and back arrow': `await tool('border', await paint()); const now = () => [...document.querySelectorAll('.sidebar [aria-current]')].map((a) => a.textContent).join(); say($('.sidebar').checkVisibility() && now() === 'Add border', 'sidebar: ' + now()); [...document.querySelectorAll('.sidebar a')].find((a) => a.textContent === 'Photo collage').click(); await wait(() => $('h1').textContent === 'Photo collage' && $('.toolbar'), 'the photo comes along'); say(now() === 'Photo collage', now()); $('.toolhead .back').click(); await wait(() => $('.drawer'), 'dashboard, with the photo'); await click('Clear'); const word = document.createRange(); word.selectNodeContents(await wait(() => $('.home h1'))); say(word.getBoundingClientRect().right <= $('.print').getBoundingClientRect().left, 'title under the picture'); say(now() === 'Dashboard', now()); return document.querySelectorAll('.sidebar details a').length + ' tools'`,
  'locked PDF': `await tool('protect-pdf', pdf(PDF, 'a.pdf')); for (const i of document.querySelectorAll('.options input')) if (/password|text/.test(i.type)) { i.value = 'secret'; i.dispatchEvent(new Event('input', { bubbles: true })) } await tool('watermark-pdf', await finish()); return await wait(() => /has a password/.test($('.under .grow').textContent) && $('.under .grow').textContent)`,
  'scrolling over a slider': `location.hash = '#/settings'; const r = await wait(() => $('input[type=range]')), was = r.value, move = (v) => { r.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })) }; move(1); say(/Very low/.test($('main').innerText), 'warning'); r.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true })); say(r.value === was && !/Very low/.test($('main').innerText), r.value); move(60); return r.value`,
  'phone menu': `await click('Menu'); const links = [...document.querySelectorAll('#menu a')].filter((a) => a.checkVisibility()); say(links.length === 4, links.length + ' links'); for (const b of document.querySelectorAll('.top .btn, .brand')) if (b.checkVisibility()) { const r = b.getBoundingClientRect(); say(r.top >= 28 && r.width >= 44 && r.right <= innerWidth, b.className + ' ' + JSON.stringify(r)) } links[2].click(); await wait(() => /Settings/.test($('h1').innerText)); return 'ok'`,
  'back asks first': `await tool('upscale', await paint()); $('.run .main').click(); await wait(() => $('.meter')); history.back(); await click('Keep working'); say($('.toolhead') && location.hash === '#/tool/upscale', 'left the page'); await wait(() => $('.stamp:not([hidden])'), 'finished', 30000); await click('Start again'); history.back(); await wait(() => $('.drop.home')); return 'ok'`,
  'what changed': `await tool('resize', await paint()); const i = [...document.querySelectorAll('input[type=number]')].find((x) => x.closest('.field, label')); await finish(); const text = await wait(() => $('.changed .pair, .changed .cmp') && $('.changed').innerText); say(/same picture at another size/.test(text), text); await tool('merge-pdf', pdf(PDF, 'a.pdf'), pdf(PDF, 'b.pdf')); await finish(); say(/one PDF now/.test($('.changed').innerText), $('.changed').innerText); return 'ok'`,
  home: `give(await paint(), await paint('b.png')); await wait(() => $('.drawer')); say(/Compress 2 images/.test($('.drawers').innerText), $('.drawers').innerText); return document.querySelectorAll('.family a').length + ' tools'`,
  'every tool page opens': `const ids = [...new Set([...document.querySelectorAll('.family a')].map((a) => a.hash))]; for (const id of ids) { location.hash = id; await wait(() => location.hash === id && $('.toolhead h1') && document.title.startsWith($('h1').textContent), id, 5000) } return ids.length`,
  compress: `await tool('compress', await paint()); await wait(() => /After: \\d/.test($('.tag2.r').textContent), 'preview'); return (await finish()).name`,
  crop: `await tool('crop', await paint()); await wait(() => $('.frame img').naturalWidth); await click('Square'); const s = await size(await finish()); say(new Set(s.split('x')).size === 1, s); return s`,
  resize: `await tool('resize', await paint()); say(document.querySelectorAll('.fields > :not([hidden])').length === 5, 'only the options that matter'); const s = await size(await finish()); say(s === '640x480', s); return s`,
  organise: `await tool('organise-pdf', pdf(PDF, 'a.pdf'), pdf(PDF, 'b.pdf')); await wait(() => document.querySelectorAll('.paper canvas').length === 6, 'page pictures'); $('.pg .sheet').click(); await click('Turn selected pages right'); await click('Delete selected pages'); await click('Blank page'); const f = await finish(); say(f.name === 'merged-organise.pdf' || f.name.endsWith('organise.pdf'), f.name); await tool('pdf-to-images', f); $('.run .main').click(); await wait(() => /6 files/.test($('main').innerText)); return f.name`,
  sign: `await tool('sign-pdf', pdf(PDF, 'lease.pdf')); await wait(() => $('.ghost').width === 1100, 'page drawn'); await click('Type it'); await wait(() => $('dialog input')); $('dialog input').value = 'Asha Patel'; await click('Put it on the page'); await wait(() => $('.it img')); await click('Add date'); const { name } = await finish(); say(name === 'lease-signed.pdf' || !name.includes('add-text'), name); return name`,
  draw: `await tool('draw-pdf', pdf(PDF, 'notes.pdf')); await wait(() => $('.ghost').width === 1100); const r = $('.sheetbig').getBoundingClientRect(); pull($('.sheetbig'), r.x + 50, r.y + 200, 200, 80); say($('.ink polyline').getAttribute('points').split(' ').length > 5, 'line'); return (await finish()).name`,
  redact: `await tool('redact-pdf', pdf(PDF, 'secret.pdf')); await wait(() => $('.ghost').width === 1100); await click('Add black box'); return (await finish()).name`,
  form: `await tool('fill-form', pdf(FORM, 'form.pdf')); const i = await wait(() => $('.work .field input')); i.value = 'Asha'; i.dispatchEvent(new Event('input', { bubbles: true })); const f = await finish(); await tool('form-data', f); return /Asha/.test(await (await finish()).text()) || say(false, 'answer missing')`,
  'nothing marked': `await tool('extract-pages', pdf(PDF, 'a.pdf')); await wait(() => $('.paper canvas')); $('.run .main').click(); await wait(() => /Nothing is marked/.test($('main').innerText)); return 'explained'`,
  timeline: `await tool('images-to-video', await paint(), await paint('b.png')); const v = await finish(); await tool('trim-video', v); const start = await wait(() => $('.times input')); await wait(() => /Keeping 4 s/.test($('.sum').innerText), 'length'); start.value = '0:01'; start.dispatchEvent(new Event('input', { bubbles: true })); await wait(() => /Keeping 3 s/.test($('.sum').innerText)); const cut = await finish(); await tool('split-video', cut); await wait(() => $('.under') && $('.player video')?.duration > 2); const t = $('.track').getBoundingClientRect(); $('.track').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: t.x + t.width / 3, clientY: t.y + 5 })); await click('Cut here'); $('.run .main').click(); await wait(() => /2 files/.test($('main').innerText), 'two parts'); return cut.name`,
  workflow: `location.hash = '#/workflows'; await wait(() => $('.step')); give(await paint(), await paint('b.png')); await wait(() => $('.toolbar')); const z = await finish(); say(z.name.endsWith('.zip') && z.size > 500, z.name); return z.name + ' ' + z.size`,
  describe: `await click('Search'); const i = await wait(() => $('.finder input')); i.value = 'my photo is too big, it must be under 200 kb'; i.dispatchEvent(new Event('input')); const top = $('.finder .tool').innerText; say(top.startsWith('Compress image under 200 KB'), top); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })); await wait(() => location.hash === '#/tool/compress' && $('.toolhead')); give(await paint()); await wait(() => [...document.querySelectorAll('.fields input[type=number]')].some((n) => n.value === '200'), 'size filled in'); return top.split('\\n')[0]`,
  html: `location.hash = '#/tool/from-html'; const code = await wait(() => $('.code')); code.value = '<title>Card</title><style>:root{--c:rgb(0,128,0)}body{margin:0;height:200vh;background:var(--c)}i{position:absolute;left:0;top:0;width:100px;height:100px;background:red;animation:m 1s linear forwards}@keyframes m{to{left:600px}}b{position:absolute;left:0;top:300px;width:100px;height:100px;background:blue}</style><i></i><b id=b @click="x"></b><script>setTimeout(()=>{b.style.left="600px"},900);try{parent.document.title="x";b.remove()}catch{}try{localStorage;b.remove()}catch{}fetch("/files.json").then(()=>b.remove(),()=>{})</' + 'script>'; await click('Make it'); await wait(() => /Card.png is ready/.test($('.linkout').innerText), 'picture'); $('.linkout .main').click(); const f = await wait(() => saved.at(-1)), s = await size(f); say(s === '2560x2880', s); const bmp = await createImageBitmap(f), c = new OffscreenCanvas(2560, 2880), g = c.getContext('2d'); g.drawImage(bmp, 0, 0); const at = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3).join(); say(at(1300, 100) === '255,0,0' && at(1300, 700) === '0,0,255' && at(100, 100) === '0,128,0' && at(100, 2800) === '0,128,0', 'colours: ' + [at(1300, 100), at(1300, 700), at(100, 100), at(100, 2800)].join(' | ')); return s`,
  'html to pdf, gif, video': `location.hash = '#/tool/from-html'; await wait(() => $('.code')); const sizes = []; for (const as of ['pdf', 'gif', 'video']) { const old = saved.length; document.querySelector('input[value=' + as + ']').click(); await click('Make it'); await wait(() => /is ready/.test($('.linkout').innerText), as); $('.linkout .main').click(); const f = await wait(() => saved.length > old && saved.at(-1)); sizes.push(f.name + ' ' + f.size); say(f.size > 2000, f.name) } return sizes.join(', ')`,
  theme: `const now = () => document.documentElement.dataset.theme, was = now(); await click(was === 'dark' ? 'Switch to day' : 'Switch to night'); await wait(() => now() !== was); return now()`,
  link: `location.hash = '#/tool/save-link'; const i = await wait(() => $('.linkform input')); i.value = 'http://127.0.0.1/'; $('.linkform').requestSubmit(); return (await wait(() => $('.linkout .note'), 'refusal')).innerText`,
}

const app = createApp({ root: 'dist' }).listen(0, '127.0.0.1')
await new Promise((r) => app.once('listening', r))
const home = process.env.SITE ?? `http://127.0.0.1:${app.address().port}/`
const profile = mkdtempSync(join(tmpdir(), 'dgt-ui-'))
const chrome = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,1000', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' })
let failed = 0

/** After the server is gone. */
const offline = {
  'save for offline': `location.hash = '#/settings'; await click('Save all tools'); await wait(() => button('Remove saved tools'), 'saved'); await wait(() => navigator.serviceWorker.controller); return (await (await caches.open('app')).keys()).length + ' files'`,
  'works offline': `say(!(await fetch('/api/find').catch(() => null)), 'the server should be gone'); await tool('compress', await paint()); const f = await finish(); await tool('merge-pdf', pdf(PDF, 'a.pdf'), pdf(PDF, 'b.pdf')); await finish(); location.hash = '#/tool/from-html'; await wait(() => $('.code')); await click('Make it'); await wait(() => /is ready/.test($('.linkout').innerText), 'code'); return f.name`,
}

async function scenario(port, name, code) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(home)}`, { method: 'PUT' })).json()
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }))
  const waiting = new Map(), problems = []
  let id = 0
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) waiting.get(m.id)?.(m.result)
    else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push(m.params.args.map((a) => a.description ?? a.value).join(' '))
    // The server's answer to a refused link is expected to be an error.
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !['link', 'works offline'].includes(name)) problems.push(m.params.entry.text)
  }
  const send = (method, params = {}) => new Promise((resolve) => (waiting.set(++id, resolve), socket.send(JSON.stringify({ id, method, params }))))
  await Promise.all([send('Runtime.enable'), send('Log.enable'), send('Page.enable')])
  if (phones.includes(name)) { await send('Emulation.setDeviceMetricsOverride', { ...(name === 'phone held sideways' ? { width: 915, height: 412 } : { width: 360, height: 760 }), deviceScaleFactor: 1, mobile: true }); await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 28, topMax: 28, bottom: 48, bottomMax: 48 } }) }
  const started = Date.now()
  // A new tab starts on an empty page, and code sent before ours has loaded is lost.
  while (!(await send('Runtime.evaluate', { expression: `location.href.startsWith('${home}') && document.readyState === 'complete'` }))?.result?.value) await sleep(50)
  const { result, exceptionDetails } = await Promise.race([
    send('Runtime.evaluate', { expression: `(async () => { ${helpers}\n${code} })()`, awaitPromise: true, returnByValue: true }),
    sleep(35_000, { exceptionDetails: { text: 'took too long' } }, { ref: false }),
  ])
  const error = exceptionDetails && (exceptionDetails.exception?.description ?? exceptionDetails.text)
  if (process.env.SHOTS) writeFileSync(join(process.env.SHOTS, `${name.replace(/\W+/g, '-')}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64'))
  if (error || problems.length) failed++
  console.log(`${error || problems.length ? 'FAIL' : 'PASS'} ${name} (${((Date.now() - started) / 1000).toFixed(1)} s) ${error ?? result.value}${problems.map((p) => `\n     ${p}`).join('')}`)
  socket.close()
  await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`)
}

try {
  let port
  for (let i = 0; !port && i < 100; i++, await sleep(100)) try { port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0] } catch {}
  const queue = Object.entries(scenarios).filter(([name]) => !process.argv[2] || name.includes(process.argv[2]))
  // Three tabs at once: each starts several workers of its own.
  await Promise.all([1, 2, 3].map(async () => { for (let s; (s = queue.shift()); ) await scenario(port, ...s).catch((e) => (failed++, console.log(`FAIL ${s[0]} ${e}`))) }))
  if (!process.env.SITE && (!process.argv[2] || 'offline'.includes(process.argv[2]))) {
    await scenario(port, 'save for offline', offline['save for offline'])
    app.closeAllConnections()
    await new Promise((r) => app.close(r))
    await scenario(port, 'works offline', offline['works offline'])
  }
} finally {
  chrome.kill()
  app.closeAllConnections()
  app.close()
  await sleep(500)
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
console.log(`done ${failed} failed`)
process.exit(failed ? 1 : 0)
