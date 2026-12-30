// Open /test/browser.html with "npm run dev". Checks what Node cannot: workers, WebAssembly loading and cancelling.
import { getTools, run } from '../src/engine/client'
import { mediaChecks } from './media'

const lines: string[] = []
const check = async (name: string, fn: () => Promise<unknown>) => {
  try {
    const ok = await fn()
    lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  } catch (e) {
    lines.push(`FAIL ${name}: ${e}`)
  }
}

const canvas = new OffscreenCanvas(64, 48)
const ctx = canvas.getContext('2d')!
ctx.fillStyle = 'red'
ctx.fillRect(0, 0, 64, 48)
const png = new File([await canvas.convertToBlob()], 'red.png')
const one = async (tool: string, file: File, options = {}) => {
  const [r] = await run(tool, [file], options)
  if (r.error) throw r.error
  return new File([r.output[0].bytes], r.output[0].name)
}

await check('lists tools', async () => (await getTools()).length > 60)
await Promise.all([
  ...['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'ico'].map((format) =>
    check(`png -> ${format} -> webp`, async () => (await one('convert', await one('convert', png, { format }))).size > 0),
  ),
  check('svg', async () => (await one('svg-to-image', new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path d="M0 0h9v9"/></svg>'], 'a.svg'))).size > 0),
  check('resize', async () => (await createImageBitmap(await one('resize', png, { longest: 32 }))).width === 32),
  check('pdf with password', async () => {
    const locked = await one('protect-pdf', await one('images-to-pdf', png), { password: 'x' })
    const [bad] = await run('unlock-pdf', [locked], { password: 'y' })
    return /Wrong password/.test(bad.error!) && (await one('unlock-pdf', locked, { password: 'x' })).size > 0
  }),
  check('pdf page to image and text', async () => {
    const pdf = await one('text-to-pdf', new File(['Hello print shop'], 'a.txt'))
    const image = await createImageBitmap(await one('pdf-to-images', pdf, { dpi: '96' }))
    const words = await (await one('pdf-to-text', pdf)).text()
    return image.width === 794 && words.includes('Hello print shop')
  }),
  check('redact and watermark', async () => {
    const pdf = await one('text-to-pdf', new File(['Secret'], 'a.txt'))
    const [r] = await run('pdf-to-text', [await one('redact-pdf', pdf, { areas: '1: 0, 0, 100, 20' })], {})
    return /no text/.test(r.error!) && (await one('watermark-image', png, { text: 'me' })).size > 0
  }),
  check('every image tool works on a real browser image', async () => {
    const needsText = { text: 'x', pattern: 'x-{n}' }
    const broken: string[] = []
    for (const t of (await getTools()).filter((t) => t.category === 'image' && t.accept.includes('png') && t.id !== 'image-to-text')) {
      const options = Object.fromEntries(Object.entries(needsText).filter(([k]) => t.options.some((o) => o.key === k)))
      const [r] = await run(t.id, t.mode === 'all' ? [png, png] : [png], options)
      if (r.error || !r.output.length) broken.push(`${t.id}: ${r.error} ${r.detail}`)
    }
    if (broken.length) throw broken.join('\n')
    return true
  }),
  check('read text in a picture and a scan', async () => {
    // Drawn as a picture, so the words can only come from text recognition.
    const [scan] = [await one('grayscale-pdf', await one('text-to-pdf', new File(['Damn good toolkit 2026'], 'a.txt'), { font: 24 }))]
    const words = await (await one('image-to-text', await one('pdf-to-images', scan))).text()
    const layered = await (await one('pdf-to-text', await one('searchable-pdf', scan))).text()
    if (!/good toolkit 2026/i.test(words) || !/good\s+toolkit\s+2026/i.test(layered)) throw JSON.stringify([words, layered])
    return true
  }),
  check('gujarati in a pdf', async () => (await one('text-to-pdf', new File(['નમસ્તે, કેમ છો?'], 'a.txt'))).size > 3000),
  check('one bad file does not stop the rest', async () => {
    const r = await run('convert', [png, new File(['junk'], 'bad.png'), png], {})
    return !r[0].error && !!r[1].error && !r[2].error
  }),
  check('cancel', async () => {
    const stop = new AbortController()
    const job = run('convert', Array(50).fill(png), {}, { signal: stop.signal, onResult: () => stop.abort() })
    return job.then(() => false, (e) => e.name === 'AbortError')
  }),
])
await mediaChecks(check)
document.querySelector('#out')!.textContent = [...lines, `done ${lines.filter((l) => l.startsWith('FAIL')).length} failed`].join('\n')
