import { type Raster, UserError } from './types'

// Browsers fail unpredictably beyond roughly this size, so stop early with a clear message.
const MAX_PIXELS = 200_000_000

/** Browser ImageData loses its width and height when copied with { ...image }, so tools only ever get plain objects. */
export const plain = ({ width, height, data }: Raster | ImageData): Raster => ({ width, height, data: data as Raster['data'] })

export function blank(width: number, height: number, [r, g, b, a]: number[] = [0, 0, 0, 0]): Raster {
  if (width < 1 || height < 1) throw new UserError('The image would be empty.')
  if (width * height > MAX_PIXELS) throw new UserError(`${width} x ${height} is too large to process.`)
  const data = new Uint8ClampedArray(width * height * 4)
  if (r || g || b || a) new Uint32Array(data.buffer).fill(((a << 24) | (b << 16) | (g << 8) | r) >>> 0)
  return { width, height, data }
}

/** Copies src onto dst at (x, y), blending transparency and clipping to the edges. */
export function paste(dst: Raster, src: Raster, x: number, y: number): Raster {
  const x0 = Math.max(0, -x)
  const x1 = Math.min(src.width, dst.width - x)
  for (let sy = Math.max(0, -y); sy < Math.min(src.height, dst.height - y); sy++) {
    for (let sx = x0; sx < x1; sx++) {
      const s = (sy * src.width + sx) * 4
      const d = ((sy + y) * dst.width + sx + x) * 4
      const sa = src.data[s + 3] / 255
      const da = (dst.data[d + 3] / 255) * (1 - sa)
      const a = sa + da
      if (!a) continue
      for (let c = 0; c < 3; c++) dst.data[d + c] = (src.data[s + c] * sa + dst.data[d + c] * da) / a
      dst.data[d + 3] = a * 255
    }
  }
  return dst
}

export function crop(src: Raster, x: number, y: number, width: number, height: number): Raster {
  const out = blank(width, height)
  for (let row = 0; row < height; row++) {
    const from = ((row + y) * src.width + x) * 4
    out.data.set(src.data.subarray(from, from + width * 4), row * width * 4)
  }
  return out
}

/** A copy whose corners are cut to a circle of radius r. */
export function roundOff(image: Raster, r: number): Raster {
  const { width: w, height: h } = image
  const data = image.data.slice()
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = Math.max(r - x - 0.5, x + 0.5 - (w - r), 0)
      const dy = Math.max(r - y - 0.5, y + 0.5 - (h - r), 0)
      if (dx && dy) data[(y * w + x) * 4 + 3] *= Math.min(1, Math.max(0, r - Math.hypot(dx, dy) + 0.5))
    }
  return { ...image, data }
}

export function solid({ data }: Raster): boolean {
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return false
  return true
}

/** Puts transparent areas on a solid colour, for formats without transparency. */
export const flatten = (src: Raster, rgb = [255, 255, 255]) => solid(src) ? src : paste(blank(src.width, src.height, [...rgb, 255]), src, 0, 0)

/** Runs fn on every pixel's colour. Transparency is kept. */
export function mapColors(src: Raster, fn: (r: number, g: number, b: number) => [number, number, number]): Raster {
  const data = new Uint8ClampedArray(src.data)
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = fn(data[i], data[i + 1], data[i + 2])
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
  }
  return { ...src, data }
}

/** Builds an image by asking which source pixel belongs at each output position. */
export function remap(src: Raster, width: number, height: number, from: (x: number, y: number) => [number, number]): Raster {
  const out = blank(width, height)
  const s32 = new Uint32Array(src.data.buffer)
  const d32 = new Uint32Array(out.data.buffer)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [sx, sy] = from(x, y)
      d32[y * width + x] = s32[sy * src.width + sx]
    }
  return out
}

export const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b
