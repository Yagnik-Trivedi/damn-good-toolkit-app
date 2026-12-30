import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('spreads an edge, and leaves flat colour alone', async () => {
  const edge = await edit('blur', paint(40, 4, (x) => (x < 20 ? [0, 0, 0] : [255, 255, 255])), { radius: 3 })
  expect(at(edge, 20, 2)[0]).toBeGreaterThan(90)
  expect(at(edge, 20, 2)[0]).toBeLessThan(170)
  expect(at(edge, 0, 0)[0]).toBe(0)
  expect(at(await edit('blur', paint(9, 9, () => [100, 150, 200])), 0, 0)).toEqual([100, 150, 200, 255])
})
