import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('keeps the chosen area and never reads outside the image', async () => {
  const r = await edit('crop', quarters(8, 4), { x: 50, y: 50, width: 50, height: 50 })
  expect([r.width, r.height, at(r, 0, 0)]).toEqual([4, 2, [255, 255, 255, 255]])
  const edge = await edit('crop', quarters(8, 4), { x: 100, y: 100 })
  expect([edge.width, edge.height]).toEqual([1, 1])
})
