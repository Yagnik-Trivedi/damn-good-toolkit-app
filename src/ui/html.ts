// Turns HTML code into pictures. The code runs in public/sandbox.html and never in this page.
import { UserError } from '../engine/types'

/** Set in vite.config.ts. */
declare const SANDBOX_URL: string

interface Snap { markup: string; height: number; fontSize: string; title: string; solid: [number, number][] }
export interface HtmlOptions {
  as: 'image' | 'pdf' | 'gif' | 'video'
  format: string; width: number; height: number; whole: boolean; scale: number; wait: number; seconds: number; fps: number
}
const MAX_SIDE = 16_000
const MAX_FRAMES = 600

/** A sandboxed frame does not get files from our service worker, only from the browser's own cache. Opening it once puts it there. */
export function keepSandbox() {
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.setAttribute('sandbox', '')
  frame.src = SANDBOX_URL
  frame.onload = () => frame.remove()
  document.body.append(frame)
}

/** Shows the code in a frame. live plays it in real time; otherwise time only moves with step(). */
export async function openHtml(html: string, { width, height, live = false }: { width: number; height: number; live?: boolean }, host: Element, signal?: AbortSignal) {
  const frame = document.createElement('iframe')
  frame.title = 'Preview of your code'
  frame.setAttribute('sandbox', 'allow-scripts') // without allow-same-origin, so it is a stranger to us
  Object.assign(frame.style, { width: `${width}px`, height: `${height}px`, border: '0', background: '#fff' })
  const waiting = new Map<number, (reply: { result?: unknown; error?: string }) => void>()
  const listen = (e: MessageEvent) => { if (e.source === frame.contentWindow) waiting.get(e.data?.id)?.(e.data) }
  const close = () => { removeEventListener('message', listen); frame.remove() }
  let last = 0
  const ask = <T>(message: object) => new Promise<T>((resolve, reject) => {
    const id = ++last, stop = () => done(() => reject(signal!.reason))
    const slow = setTimeout(() => done(() => reject(new UserError(navigator.onLine ? 'This code takes too long to respond.' : 'Connect to the internet once to use this tool.'))), 20_000)
    const done = (then: () => void) => { clearTimeout(slow); waiting.delete(id); signal?.removeEventListener('abort', stop); then() }
    signal?.addEventListener('abort', stop, { once: true })
    waiting.set(id, ({ result, error }) => done(() => (error ? reject(new UserError('This code could not be shown.', { cause: error })) : resolve(result as T))))
    frame.contentWindow!.postMessage({ ...message, id }, '*')
  })
  addEventListener('message', listen)
  frame.src = SANDBOX_URL
  try {
    signal?.throwIfAborted()
    const ready = new Promise((resolve) => { frame.onload = resolve })
    host.append(frame)
    await ready
    await ask({ do: 'open', html, live })
  } catch (e) { close(); throw e }
  return { step: (ms: number) => ask<void>({ do: 'step', ms }), snap: () => ask<Snap>({ do: 'snap' }), close }
}

/** Draws the part of the page from top to bottom, one screen at a time, so that "100vh" keeps its meaning. */
async function draw({ markup, height, fontSize }: Snap, o: HtmlOptions, top: number, bottom: number, scale: number): Promise<OffscreenCanvas> {
  const canvas = new OffscreenCanvas(Math.round(o.width * scale), Math.max(1, Math.round((bottom - top) * scale))), g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  for (let y = top; y < bottom; y += o.height) {
    const image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" style="font-size:${parseFloat(fontSize) || 16}px"><foreignObject x="0" y="${-y}" width="${o.width}" height="${Math.max(o.height, +height || 0)}">${markup}</foreignObject></svg>`)}`
    await image.decode().catch((e) => { throw new UserError('This page has something in it that cannot be turned into a picture.', { cause: e }) })
    g.drawImage(image, 0, Math.round((y - top) * scale), o.width * scale, o.height * scale)
  }
  return canvas
}

/** Splits a tall page where there is a gap between lines. */
export function pageBreaks(height: number, page: number, solid: [number, number][]): number[] {
  const cuts = [0]
  while (height - cuts.at(-1)! > page + 1) {
    const from = cuts.at(-1)!
    let cut = from + page
    for (let hit; (hit = solid.find(([a, b]) => a < cut - 0.5 && b > cut + 0.5)); ) cut = hit[0]
    cuts.push(cut > from + page / 3 ? cut : from + page) // something taller than a page has to be cut
  }
  return [...cuts, height]
}

/** One picture, one per PDF page, or one per moment for GIF and video. */
export async function renderHtml(html: string, o: HtmlOptions, { signal, progress }: { signal?: AbortSignal; progress?: (fraction: number) => void } = {}): Promise<{ name: string; frames: File[] }> {
  const moving = o.as === 'gif' || o.as === 'video', count = moving ? Math.max(1, Math.round(o.seconds * o.fps)) : 1
  if (count > MAX_FRAMES) throw new UserError(`That is ${count} pictures, and ${MAX_FRAMES} is the most. Choose fewer seconds or fewer pictures per second.`)
  const host = document.createElement('div')
  host.className = 'offstage'
  host.setAttribute('aria-hidden', 'true')
  document.body.append(host)
  try {
    const page = await openHtml(html, o, host, signal)
    const save = async (canvas: OffscreenCanvas, name: string, type = 'png') => new File([await canvas.convertToBlob({ type: `image/${type === 'jpg' ? 'jpeg' : type}`, quality: 0.92 })], `${name}.${type}`)
    try {
      if (!moving) for (let t = 0; t < o.wait * 1000; t += 1000 / 60) await page.step(1000 / 60)
      let snap = await page.snap()
      const name = String(snap.title).replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').trim().slice(0, 60) || 'page'
      const frames: File[] = []
      if (moving) {
        for (let i = 0; i < count; i++) {
          if (i) { await page.step(1000 / o.fps); snap = await page.snap() }
          frames.push(await save(await draw(snap, o, 0, o.height, 1), `${name}-${i + 1}`))
          progress?.((i + 1) / count)
        }
      } else {
        const height = o.whole ? Math.max(1, Math.min(+snap.height || o.height, 200_000)) : o.height
        const cuts = o.as === 'pdf' ? pageBreaks(height, Math.round(o.width * Math.SQRT2), snap.solid) : [0, height]
        if (o.as === 'image' && Math.max(height, o.width) * o.scale > MAX_SIDE) throw new UserError('This page is too tall for one picture. Choose a lower sharpness, or save it as a PDF.')
        for (let i = 1; i < cuts.length; i++) {
          signal?.throwIfAborted()
          frames.push(await save(await draw(snap, o, cuts[i - 1], cuts[i], o.scale), o.as === 'pdf' ? `${name}-${i}` : name, o.as === 'pdf' ? 'png' : o.format))
          progress?.(i / (cuts.length - 1))
        }
      }
      return { name, frames }
    } finally { page.close() }
  } finally { host.remove() }
}
