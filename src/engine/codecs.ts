import { extOf } from './names'
import { encodeBmp, encodeIco } from './containers'
import { detect } from './detect'
import { decodeGif, encodeGif, type GifFrame } from './gif'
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
      case 'webp':
        return (await (await import('@jsquash/webp/decode.js')).default(buffer)) as Raster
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
        return { width: page.width, height: page.height, data: new Uint8ClampedArray(UTIF.toRGBA8(page).buffer as ArrayBuffer) }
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
  throw new UserError(`${name} is not a supported image${extOf(name) ? ` (.${extOf(name)})` : ''}.`)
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

export async function resize(image: Raster, width: number, height: number): Promise<Raster> {
  width = Math.max(1, Math.round(width))
  height = Math.max(1, Math.round(height))
  if (width === image.width && height === image.height) return image
  blank(width, height) // enforces the size limit
  return plain(await (await import('@jsquash/resize')).default(image as ImageData, { width, height }))
}

/** Every frame of a moving GIF, or null for a still picture. */
export function movie(bytes: Bytes): GifFrame[] | null {
  if (detect(bytes) !== 'gif') return null
  try {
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
