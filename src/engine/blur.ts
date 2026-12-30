import type { Raster } from './types'

/** Three box blurs look the same as a Gaussian blur and cost the same at any radius. */
export function blur(image: Raster, radius: number): Raster {
  const { width, height } = image
  let src = Float32Array.from(image.data)
  // Weight colour by alpha so transparent pixels do not darken edges.
  for (let i = 0; i < src.length; i += 4) for (let c = 0; c < 3; c++) src[i + c] *= src[i + 3] / 255
  const pass = (length: number, lines: number, step: number, lineStep: number) => {
    const out = new Float32Array(src.length)
    const size = radius * 2 + 1
    for (let line = 0; line < lines; line++)
      for (let c = 0; c < 4; c++) {
        const at = (i: number) => src[(line * lineStep + Math.min(length - 1, Math.max(0, i)) * step) * 4 + c]
        let sum = 0
        for (let i = -radius; i <= radius; i++) sum += at(i)
        for (let i = 0; i < length; i++) {
          out[(line * lineStep + i * step) * 4 + c] = sum / size
          sum += at(i + radius + 1) - at(i - radius)
        }
      }
    src = out
  }
  for (let i = 0; i < 3; i++) {
    pass(width, height, 1, width)
    pass(height, width, width, 1)
  }
  for (let i = 0; i < src.length; i += 4) for (let c = 0; c < 3; c++) src[i + c] = src[i + 3] > 0.01 ? (src[i + c] * 255) / src[i + 3] : 0
  return { width, height, data: Uint8ClampedArray.from(src) }
}
