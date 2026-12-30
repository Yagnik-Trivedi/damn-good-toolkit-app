import type { Model } from './ai'
import { blank } from './raster'
import type { Raster } from './types'

const TILE = 128
const EDGE = 8 // shared with the neighbouring tile and thrown away, so seams do not show
const STEP = TILE - 2 * EDGE

export const tileCount = (width: number, height: number) => Math.ceil(width / STEP) * Math.ceil(height / STEP)

/** Doubles an image piece by piece with a model that doubles one tile. Transparency is left solid. */
export async function double(image: Raster, model: Model, onTile: () => void): Promise<Raster> {
  const { width: w, height: h, data } = image
  const out = blank(w * 2, h * 2, [0, 0, 0, 255])
  const input = new Float32Array(3 * TILE * TILE)
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))
  for (let top = 0; top < h; top += STEP)
    for (let left = 0; left < w; left += STEP) {
      for (let y = 0; y < TILE; y++)
        for (let x = 0; x < TILE; x++) {
          const from = (clamp(top + y - EDGE, h - 1) * w + clamp(left + x - EDGE, w - 1)) * 4
          for (let c = 0; c < 3; c++) input[c * TILE * TILE + y * TILE + x] = data[from + c] / 255
        }
      const result = await model(input, TILE)
      const size = TILE * 2
      for (let y = 0; y < Math.min(STEP, h - top) * 2; y++)
        for (let x = 0; x < Math.min(STEP, w - left) * 2; x++) {
          const to = ((top * 2 + y) * out.width + left * 2 + x) * 4
          for (let c = 0; c < 3; c++) out.data[to + c] = result[c * size * size + (y + EDGE * 2) * size + x + EDGE * 2] * 255
        }
      onTile()
    }
  return out
}
