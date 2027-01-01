import { encodeBmp, encodeIco, joinWebp, splitWebp } from './containers'
import { detect } from './detect'
import { countGif, decodeGif, encodeGif, type GifFrame } from './gif'
import { blank, flatten, paste, plain } from './raster'
import { type Bytes, type FileData, type Raster, UserError } from './types'

export const IMAGE_INPUTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tif', 'tiff', 'heic', 'heif', 'ico', 'svg']
export const IMAGE_OUTPUTS = ['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff', 'ico']

/** What "keep the same format" means for this file. Formats we cannot write become PNG or JPG. */
export function sameFormat(bytes: Bytes): string {
  const f = detect(bytes)
  return f === 'heic' ? 'jpg' : IMAGE_OUTPUTS.includes(f) ? f : 'png'
}

/** Decodes the first frame or page, with phone rotation applied. Codecs load only when needed. */
export const decode = async (file: FileData): Promise<Raster> => plain(await decodeAny(file))

async function decodeAny({ name, bytes }: FileData): Promise<Raster> {
  const format = detect(bytes)
  const buffer = bytes.slice().buffer
  try {
    switch (format) {
      case 'jpg':
        // The browser is faster, and knows CMYK and wide colour. Pictures it refuses get a second chance.
        return (await native(bytes)) ?? ((await (await import('@jsquash/jpeg/decode.js')).default(buffer, { preserveOrientation: true })) as Raster)
      case 'png':
        return (await (await import('@jsquash/png/decode.js')).default(buffer)) as Raster
      case 'webp': {
        const first = await webpFrames(bytes).next()
        return first.done ? await stillWebp(bytes) : first.value.image
      }
      case 'avif':
        return (await (await import('@jsquash/avif/decode.js')).default(buffer)) as Raster
      case 'gif': {
        const first = decodeGif(bytes).next()
        if (first.done) throw new Error('no frames')
        return first.value.image
      }
      case 'tiff': {
        const { default: UTIF } = await import('utif2')
        const page = UTIF.decode(buffer)[0]
        UTIF.decodeImage(buffer, page)
        // For print colours this library looks for a "window", which a worker does not have.
        const scope = globalThis as { window?: unknown }, lend = !('window' in scope)
        if (lend) scope.window = scope
        try {
          return { width: page.width, height: page.height, data: new Uint8ClampedArray(UTIF.toRGBA8(page).buffer as ArrayBuffer) }
        } finally {
          if (lend) delete scope.window
        }
      }
      case 'svg':
        return await (await import('./resvg')).rasterizeSvg(bytes)
      case 'heic': {
        const { heicTo } = await import('heic-to/next')
        return fromBitmap(await heicTo({ blob: new Blob([bytes]), type: 'bitmap' }))
      }
      case 'bmp':
      case 'ico':
        return fromBitmap(await createImageBitmap(new Blob([bytes])))
    }
  } catch (e) {
    if (e instanceof UserError) throw e
    throw new UserError(`${name} could not be read. It may be damaged.`, { cause: e })
  }
  throw new UserError(`${name} is not a picture we can read. It may be damaged, or another kind of file with the wrong name.`)
}

const native = async (bytes: Bytes) =>
  typeof createImageBitmap === 'function' ? createImageBitmap(new Blob([bytes])).then(fromBitmap).catch(() => null) : null

function fromBitmap(bitmap: ImageBitmap): Raster {
  const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height) as Raster
}

const BIG = 12_000_000

/** Saves with the browser itself: a little larger, but many times faster on big photos. */
export async function encodeCanvas(canvas: OffscreenCanvas, format: string, quality: number): Promise<Bytes> {
  const type = `image/${format === 'jpg' ? 'jpeg' : format}`
  const blob = await canvas.convertToBlob({ type, quality: quality / 100 })
  if (blob.type !== type) throw new Error(`The browser cannot write ${format}`)
  return new Uint8Array(await blob.arrayBuffer())
}

export async function encode(image: Raster, format: string, quality = 80): Promise<Bytes> {
  if (format === 'jpg') image = flatten(image)
  const data = image as ImageData
  if (image.width * image.height > BIG && globalThis.OffscreenCanvas && ['jpg', 'webp'].includes(format)) {
    const fast = await (async () => {
      const canvas = new OffscreenCanvas(image.width, image.height)
      canvas.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(image.data, image.width, image.height), 0, 0)
      return encodeCanvas(canvas, format, quality)
    })().catch(() => null)
    if (fast) return fast
  }
  switch (format) {
    case 'jpg':
      return new Uint8Array(await (await import('@jsquash/jpeg/encode.js')).default(data, { quality }))
    case 'png':
      return new Uint8Array(await (await import('@jsquash/png/encode.js')).default(data))
    case 'webp':
      return new Uint8Array(await (await import('@jsquash/webp/encode.js')).default(data, { quality }))
    case 'avif':
      return new Uint8Array(await (await import('@jsquash/avif/encode.js')).default(data, { quality, speed: 8 }))
    case 'gif':
      return encodeGif([{ image, delay: 0 }])
    case 'bmp':
      return encodeBmp(image)
    case 'tiff': {
      const { default: UTIF } = await import('utif2')
      return new Uint8Array(UTIF.encodeImage(new Uint8Array(image.data.buffer), image.width, image.height))
    }
    case 'ico':
      return encodeIco([{ size: 256, png: await encode(await fitSquare(image, 256), 'png') }])
  }
  throw new UserError(`Cannot write .${format} files.`)
}

/** `exact` mixes colours as light does. That takes four times as long, and does not show in a blurred background. */
export async function resize(image: Raster, width: number, height: number, exact = true): Promise<Raster> {
  width = Math.max(1, Math.round(width))
  height = Math.max(1, Math.round(height))
  if (width === image.width && height === image.height) return image
  blank(width, height) // enforces the size limit
  return plain(await (await import('@jsquash/resize')).default(image as ImageData, { width, height, linearRGB: exact }))
}

const stillWebp = async (bytes: Bytes) => (await (await import('@jsquash/webp/decode.js')).default(bytes.slice().buffer)) as Raster

/** Full frames of a moving WebP, with its partial updates already combined. */
async function* webpFrames(bytes: Bytes): AsyncGenerator<GifFrame> {
  const { width, height, frames } = splitWebp(bytes)
  if (!frames.length) return
  const whole = blank(width, height)
  const wipe = (f: { x: number; y: number; width: number; height: number }) => {
    for (let y = f.y; y < Math.min(f.y + f.height, height); y++) whole.data.fill(0, (y * width + f.x) * 4, (y * width + Math.min(f.x + f.width, width)) * 4)
  }
  for (const f of frames) {
    const image = await stillWebp(f.webp)
    if (!f.blend) wipe(f)
    paste(whole, image, f.x, f.y)
    yield { image: { ...whole, data: whole.data.slice() }, delay: f.delay || 100 }
    if (f.clear) wipe(f)
  }
}

/** Formats that can hold a moving picture. */
export const MOVING = ['gif', 'webp']

export function moves(bytes: Bytes): boolean {
  try {
    const format = detect(bytes)
    return (format === 'gif' ? countGif(bytes) : format === 'webp' ? splitWebp(bytes).frames.length : 0) > 1
  } catch {
    return false
  }
}

export async function encodeMovie(frames: GifFrame[], format: string, quality = 80, progress: (share: number) => void = () => {}): Promise<Bytes> {
  if (format === 'gif') return encodeGif(frames)
  const made: { webp: Bytes; delay: number }[] = []
  let before: Uint32Array | undefined
  for (const [i, { image, delay }] of frames.entries()) {
    const now = new Uint32Array(image.data.buffer)
    if (before?.length === now.length && now.every((v, k) => v === before![k])) made.at(-1)!.delay += delay // nothing moved
    else made.push({ webp: await encode(image, 'webp', quality), delay })
    before = now
    progress((i + 1) / frames.length)
  }
  return joinWebp(made, frames[0].image.width, frames[0].image.height)
}

/** Every frame of a moving GIF or WebP, or null for a still picture. */
export async function movie(bytes: Bytes): Promise<GifFrame[] | null> {
  if (!moves(bytes)) return null
  try {
    if (detect(bytes) === 'webp') {
      const all: GifFrame[] = []
      for await (const f of webpFrames(bytes)) all.push(f)
      return all
    }
    const frames = [...decodeGif(bytes)]
    return frames.length > 1 ? frames : null
  } catch {
    return null // decode() explains what is wrong
  }
}

/** Scales to fit inside a square and centres it on transparency. */
export async function fitSquare(image: Raster, size: number): Promise<Raster> {
  const k = size / Math.max(image.width, image.height)
  const small = await resize(image, image.width * k, image.height * k)
  return paste(blank(size, size), small, (size - small.width) >> 1, (size - small.height) >> 1)
}
