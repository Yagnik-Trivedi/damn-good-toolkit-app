import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { decompressFrames, parseGIF } from 'gifuct-js'
import { blank, crop, paste } from './raster'
import type { Bytes, Raster } from './types'

export interface GifFrame {
  image: Raster
  delay: number
}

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

export function encodeGif(frames: GifFrame[], loop = true): Bytes {
  const gif = GIFEncoder()
  // If any frame has gaps, every frame must be cleared or the previous one shows through.
  const dispose = frames.some(({ image }) => image.data.some((v, i) => i % 4 === 3 && v < 128)) ? 2 : 0
  for (const { image, delay } of frames) {
    const { width, height, data } = crop(image, 0, 0, image.width, image.height)
    const palette = quantize(data, 256, { format: 'rgba4444', oneBitAlpha: true })
    const clear = palette.findIndex((c: number[]) => c[3] === 0)
    gif.writeFrame(applyPalette(data, palette, 'rgba4444'), width, height, {
      palette, delay, repeat: loop ? 0 : -1, transparent: clear >= 0, transparentIndex: Math.max(clear, 0), dispose,
    })
  }
  gif.finish()
  return gif.bytes() as Bytes
}
