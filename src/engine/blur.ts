import { solid } from './raster'
import type { Raster } from './types'

/** Columns handled together, because memory is read in rows. */
const TOGETHER = 16

/**
 * Three box blurs look the same as a Gaussian blur and cost the same at any radius.
 * It works on one line at a time, so a 50 megapixel photo needs seconds and does not fill the memory of a phone.
 */
export function blur({ width, height, data }: Raster, radius: number): Raster {
  const opaque = solid({ width, height, data }), channels = opaque ? 3 : 4
  const half = new Uint16Array(data.length) // 256 steps finer than the picture, so nothing visible is rounded away
  const size = radius * 2 + 1
  const once = (from: Float32Array, to: Float32Array, n: number) => {
    for (let c = 0; c < channels; c++) {
      let sum = 0
      for (let i = -radius; i <= radius; i++) sum += from[Math.min(n - 1, Math.max(0, i)) * 4 + c]
      for (let i = 0; i < n; i++) {
        to[i * 4 + c] = sum / size
        const next = i + radius + 1, last = i - radius
        sum += from[(next < n ? next : n - 1) * 4 + c] - from[(last > 0 ? last : 0) * 4 + c]
      }
    }
  }
  const line = new Float32Array(width * 4), spare = new Float32Array(width * 4)
  for (let y = 0; y < height; y++) {
    const at = y * width * 4
    // Colour counts less where the picture is see-through, so transparent pixels do not darken edges.
    for (let i = 0; i < line.length; i += 4) {
      const a = data[at + i + 3] / 255
      for (let c = 0; c < 3; c++) line[i + c] = data[at + i + c] * a
      line[i + 3] = data[at + i + 3]
    }
    once(line, spare, width)
    once(spare, line, width)
    once(line, spare, width)
    for (let i = 0; i < line.length; i++) half[at + i] = spare[i] * 256 + 0.5
  }
  const out = new Uint8ClampedArray(data.length)
  const columns = Array.from({ length: TOGETHER }, () => new Float32Array(height * 4)), other = new Float32Array(height * 4)
  for (let x = 0; x < width; x += TOGETHER) {
    const many = Math.min(TOGETHER, width - x)
    for (let y = 0; y < height; y++) for (let k = 0; k < many; k++) for (let c = 0, at = (y * width + x + k) * 4; c < channels; c++) columns[k][y * 4 + c] = half[at + c] / 256
    for (let k = 0; k < many; k++) {
      once(columns[k], other, height)
      once(other, columns[k], height)
      once(columns[k], other, height)
      columns[k].set(other)
    }
    for (let y = 0; y < height; y++)
      for (let k = 0; k < many; k++) {
        const at = (y * width + x + k) * 4, a = opaque ? 255 : columns[k][y * 4 + 3]
        if (a > 0.01) for (let c = 0; c < 3; c++) out[at + c] = (columns[k][y * 4 + c] * 255) / a
        out[at + 3] = a
      }
  }
  return { width, height, data: out }
}
