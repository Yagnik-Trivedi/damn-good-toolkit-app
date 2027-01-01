import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { decompressFrames, parseGIF } from 'gifuct-js'
import { blank, crop, paste } from './raster'
import type { Bytes, Raster } from './types'

export interface GifFrame {
  image: Raster
  delay: number
}

/** Counts the pictures without unpacking them. */
export const countGif = (bytes: Bytes) => parseGIF(bytes.buffer).frames.filter((f) => 'image' in f).length

/** Full frames, with GIF's partial updates already combined. */
export function* decodeGif(bytes: Bytes): Generator<GifFrame> {
  const gif = parseGIF(bytes.buffer)
  let canvas = blank(gif.lsd.width, gif.lsd.height)
  for (const f of decompressFrames(gif, true)) {
    const { left, top, width, height } = f.dims
    const before = f.disposalType === 3 ? { ...canvas, data: canvas.data.slice() } : null
    paste(canvas, { width, height, data: f.patch as Raster['data'] }, left, top)
    yield { image: { ...canvas, data: canvas.data.slice() }, delay: f.delay || 100 }
    if (before) canvas = before
    else if (f.disposalType === 2)
      for (let y = top; y < Math.min(top + height, canvas.height); y++)
        canvas.data.fill(0, (y * canvas.width + left) * 4, (y * canvas.width + Math.min(left + width, canvas.width)) * 4)
  }
}

/** Up to every 7th pixel. Enough to pick good colours from, and several times faster on photos. */
function sample(data: Raster['data'], width: number): Raster['data'] {
  let step = Math.min(7, Math.floor(data.length / 4 / 15000))
  if (step < 2) return data
  if (width % step === 0) step++ // or it would only see some of the columns
  if (width % step === 0) step++
  const all = new Uint32Array(data.buffer)
  return new Uint8ClampedArray(Uint32Array.from({ length: Math.floor(all.length / step) }, (_, i) => all[i * step]).buffer)
}

export function encodeGif(frames: GifFrame[], loop = true, colours = 256): Bytes {
  const gif = GIFEncoder()
  // If any frame has gaps, every frame must be cleared or the previous one shows through.
  const dispose = frames.some(({ image }) => image.data.some((v, i) => i % 4 === 3 && v < 128)) ? 2 : 0
  // Without gaps there is room for finer colours, so skies and skin do not turn blotchy.
  const format = dispose ? 'rgba4444' : 'rgb565'
  let before: Uint32Array | undefined
  for (const { image, delay } of frames) {
    const { width, height, data } = crop(image, 0, 0, image.width, image.height)
    const palette = quantize(dispose ? data : sample(data, width), dispose ? colours : Math.min(colours, 255), { format, oneBitAlpha: true })
    const pixels = applyPalette(data, palette, format)
    let clear = palette.findIndex((c: number[]) => c[3] === 0)
    if (!dispose) {
      // Parts that did not move are left out, which makes most files several times smaller.
      const now = new Uint32Array(data.buffer)
      if (before?.length === now.length) {
        clear = palette.push([0, 0, 0]) - 1
        for (let i = 0; i < now.length; i++) if (now[i] === before[i]) pixels[i] = clear
      }
      before = now
    }
    gif.writeFrame(pixels, width, height, {
      palette, delay, repeat: loop ? 0 : -1, transparent: clear >= 0, transparentIndex: Math.max(clear, 0), dispose,
    })
  }
  gif.finish()
  return gif.bytes() as Bytes
}
