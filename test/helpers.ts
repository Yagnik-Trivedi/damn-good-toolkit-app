import { decode, encode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import type { Bytes, FileData, OptionValues, Raster } from '../src/engine/types'

/** A test image where every pixel comes from a function of its position. */
export function paint(width: number, height: number, fn: (x: number, y: number) => number[]): Raster {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set([...fn(i % width, Math.floor(i / width)), 255].slice(0, 4), i * 4)
  return { width, height, data }
}

/** Red, green, blue and white quarters: any wrong flip or rotation is obvious. */
export const quarters = (w = 8, h = 4) =>
  paint(w, h, (x, y) => [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]][(x < w / 2 ? 0 : 1) + (y < h / 2 ? 0 : 2)])

export const at = (r: Raster, x: number, y: number) => [...r.data.slice((y * r.width + x) * 4, (y * r.width + x) * 4 + 4)]

/** Like at(), but resizing can shift a channel by 1. Snaps to the nearest 5. */
export const near = (r: Raster, x: number, y: number) => at(r, x, y).map((v) => Math.round(v / 5) * 5)

export const png = async (r: Raster, name = 'a.png'): Promise<FileData> => ({ name, bytes: await encode(r, 'png') })

export const text = (name: string, s: string): FileData => ({ name, bytes: new TextEncoder().encode(s) as Bytes })
export const str = (b: Bytes) => new TextDecoder().decode(b)

/** Runs an image tool on a raster and decodes the single result. */
export async function edit(id: string, image: Raster, options?: OptionValues): Promise<Raster> {
  const [out] = await runTool(id, [await png(image)], options)
  return decode(out)
}
