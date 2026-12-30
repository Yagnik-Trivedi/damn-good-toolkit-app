import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('removes near matches and keeps everything else', async () => {
  const r = await edit('color-to-transparent', paint(3, 1, (x) => [[255, 255, 255], [250, 250, 250], [200, 0, 0]][x]))
  expect([0, 1, 2].map((x) => at(r, x, 0)[3])).toEqual([0, 0, 255])
})
