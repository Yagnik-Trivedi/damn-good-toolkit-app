import { expect, it } from 'vitest'
import { double, tileCount } from '../src/engine/upscale'
import { at, paint } from './helpers'

it('joins tiles without gaps or shifts', async () => {
  const image = paint(250, 130, (x, y) => [x, y, (x * 7 + y * 13) % 256])
  // Stands in for the AI: doubles each pixel, so any misplaced tile shows.
  const model = async (input: Float32Array, n: number) => {
    const out = new Float32Array(3 * 4 * n * n)
    for (let c = 0; c < 3; c++) for (let y = 0; y < 2 * n; y++) for (let x = 0; x < 2 * n; x++) out[c * 4 * n * n + y * 2 * n + x] = input[c * n * n + (y >> 1) * n + (x >> 1)]
    return out
  }
  let tiles = 0
  const big = await double(image, model, () => tiles++)
  expect([big.width, big.height, tiles]).toEqual([500, 260, tileCount(250, 130)])
  for (let y = 0; y < 260; y += 3) for (let x = 0; x < 500; x += 3) expect(at(big, x, y)).toEqual(at(image, x >> 1, y >> 1))
})
