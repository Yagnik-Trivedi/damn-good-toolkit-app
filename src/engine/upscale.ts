import type { Model } from './ai'
import { blank } from './raster'
import type { Raster } from './types'

const TILE = 128
const EDGE = 10 // shared with the neighbouring tile and thrown away, so seams do not show
const STEP = TILE - 2 * EDGE
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))

export const tileCount = (width: number, height: number) => Math.ceil(width / STEP) * Math.ceil(height / STEP)

/** Enlarges an image 2 or 4 times, piece by piece, with a model that makes one tile 4 times larger. Transparency is left solid. */
export async function enlarge(image: Raster, scale: 2 | 4, model: Model, onTile: () => void): Promise<Raster> {
  const { width: w, height: h, data } = image
  const out = blank(w * scale, h * scale, [0, 0, 0, 255])
  const size = TILE * 4
  const join = 4 / scale // how many of the model's pixels, each way, make one of ours

  async function tile(left: number, top: number) {
    const input = new Float32Array(3 * TILE * TILE)
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const from = (clamp(top + y - EDGE, h - 1) * w + clamp(left + x - EDGE, w - 1)) * 4
        for (let c = 0; c < 3; c++) input[c * TILE * TILE + y * TILE + x] = data[from + c] / 255
      }
    const made = await model(input, TILE)
    // The AI smooths fine texture away, such as carving or grass, so that is added back.
    const lost = missing(input, made)
    const between = (c: number, x: number, y: number) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), at = c * TILE * TILE + y0 * TILE + x0, dx = x - x0, dy = y - y0
      return (lost[at] * (1 - dx) + lost[at + 1] * dx) * (1 - dy) + (lost[at + TILE] * (1 - dx) + lost[at + TILE + 1] * dx) * dy
    }
    for (let y = 0; y < Math.min(STEP, h - top) * scale; y++)
      for (let x = 0; x < Math.min(STEP, w - left) * scale; x++) {
        const to = ((top * scale + y) * out.width + left * scale + x) * 4
        const from = (y * join + EDGE * 4) * size + x * join + EDGE * 4
        for (let c = 0; c < 3; c++) {
          let sum = 0
          for (let j = 0; j < join; j++) for (let i = 0; i < join; i++) sum += made[c * size * size + from + j * size + i]
          out.data[to + c] = (sum / (join * join) + between(c, (x + 0.5) / scale - 0.5 + EDGE, (y + 0.5) / scale - 0.5 + EDGE)) * 255
        }
      }
    onTile()
  }

  const spots: [number, number][] = []
  for (let top = 0; top < h; top += STEP) for (let left = 0; left < w; left += STEP) spots.push([left, top])
  const lane = async () => { for (let s = spots.shift(); s; s = spots.shift()) await tile(...s) }
  await Promise.all([lane(), lane(), lane(), lane()])
  return out
}

export class WrongPicture extends Error {}

/** What the AI lost or invented: the original minus the result, shrunk back to the original size. */
function missing(input: Float32Array, made: Float32Array): Float32Array {
  const lost = new Float32Array(input.length)
  let off = 0
  for (let c = 0; c < 3; c++)
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        let sum = 0
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sum += made[c * 16 * TILE * TILE + (y * 4 + j) * TILE * 4 + x * 4 + i]
        const at = c * TILE * TILE + y * TILE + x
        off += Math.abs((lost[at] = input[at] - sum / 16))
      }
  // Some devices calculate wrongly. This is also true when the result is not a number.
  if (!(off / lost.length < 0.12)) throw new WrongPicture('The AI result does not look like the original.')
  return lost
}

/** Makes edges a little crisper, in place, so that enlarging does not look soft. */
export function crisp({ width: w, height: h, data }: Raster, amount = 0.5) {
  let above = data.slice(0, w * 4)
  for (let y = 0; y < h; y++) {
    const row = data.slice(y * w * 4, (y + 1) * w * 4)
    const below = y + 1 < h ? (y + 1) * w * 4 : y * w * 4
    for (let i = 0; i < w * 4; i++) {
      if (i % 4 === 3) continue
      const v = row[i]
      const soft = (above[i] + data[below + i] + row[i < 4 ? i : i - 4] + row[i + 4 < w * 4 ? i + 4 : i]) / 4
      data[y * w * 4 + i] = v + (v - soft) * amount
    }
    above = row
  }
}
