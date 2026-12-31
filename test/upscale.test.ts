import { expect, it } from 'vitest'
import { crisp, enlarge, tileCount } from '../src/engine/upscale'
import { at, paint } from './helpers'

// Stands in for the AI: repeats each pixel 4 times, so any misplaced tile shows.
const model = async (input: Float32Array, n: number) => {
  const out = new Float32Array(3 * 16 * n * n)
  for (let c = 0; c < 3; c++) for (let y = 0; y < 4 * n; y++) for (let x = 0; x < 4 * n; x++) out[c * 16 * n * n + y * 4 * n + x] = input[c * n * n + (y >> 2) * n + (x >> 2)]
  return out
}

it.each([2, 4] as const)('joins tiles without gaps or shifts, %i times', async (k) => {
  const image = paint(250, 130, (x, y) => [x, y, (x * 7 + y * 13) % 256])
  let tiles = 0
  const big = await enlarge(image, k, model, () => tiles++)
  expect([big.width, big.height, tiles]).toEqual([250 * k, 130 * k, tileCount(250, 130)])
  for (let y = 0; y < big.height; y += 3) for (let x = 0; x < big.width; x += 3) expect(at(big, x, y)).toEqual(at(image, Math.floor(x / k), Math.floor(y / k)))
})

it('notices a result that does not look like the original', async () => {
  const image = paint(50, 50, (x, y) => [x * 5, y * 5, 90])
  await expect(enlarge(image, 2, async (_, n) => new Float32Array(48 * n * n).fill(0.9), () => {})).rejects.toThrow(/original/)
  await expect(enlarge(image, 2, async (_, n) => new Float32Array(48 * n * n).fill(NaN), () => {})).rejects.toThrow(/original/)
})

it('sharpens edges and leaves flat colour alone', () => {
  const image = paint(20, 6, (x) => (x < 10 ? [100, 100, 100] : [150, 150, 150]))
  crisp(image)
  expect([0, 8, 9, 10, 11].map((x) => at(image, x, 3)[0])).toEqual([100, 100, 94, 156, 150])
})
