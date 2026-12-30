import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('finds the content and leaves plain images alone', async () => {
  const r = await edit('trim', paint(20, 10, (x, y) => (x >= 5 && x < 9 && y >= 2 && y < 4 ? [255, 0, 0] : [255, 255, 255])))
  expect([r.width, r.height, at(r, 0, 0)]).toEqual([4, 2, [255, 0, 0, 255]])
  expect((await edit('trim', paint(6, 6, () => [1, 2, 3]))).width).toBe(6)
})
