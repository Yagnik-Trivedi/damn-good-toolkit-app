import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('adjusts each property and defaults to no change', async () => {
  const run = async (o?: object) => at(await edit('adjust', paint(4, 4, () => [100, 150, 200]), o), 0, 0)
  expect(await run()).toEqual([100, 150, 200, 255])
  expect((await run({ brightness: 10 }))[0]).toBeGreaterThan(120)
  expect(new Set((await run({ saturation: -100 })).slice(0, 3)).size).toBe(1)
  expect((await run({ contrast: 50 }))[0]).toBeLessThan(100)
  expect((await run({ gamma: 2 }))[0]).toBeGreaterThan(150)
})
