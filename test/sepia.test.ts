import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('warms the image and does nothing at zero', async () => {
  const [r, , b] = at(await edit('sepia', paint(4, 4, () => [100, 150, 200])), 0, 0)
  expect(r).toBeGreaterThan(b)
  expect(at(await edit('sepia', paint(4, 4, () => [100, 150, 200]), { strength: 0 }), 0, 0)).toEqual([100, 150, 200, 255])
})
