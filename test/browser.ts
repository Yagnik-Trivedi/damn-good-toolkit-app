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
