import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('increases contrast at an edge', async () => {
  const r = await edit('sharpen', paint(20, 4, (x) => (x < 10 ? [100, 100, 100] : [150, 150, 150])))
  expect(at(r, 9, 2)[0]).toBeLessThan(100)
  expect(at(r, 10, 2)[0]).toBeGreaterThan(150)
})
