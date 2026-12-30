import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('centres the image', async () => {
  const r = await edit('fit-square', quarters(8, 4))
  expect([r.width, r.height, at(r, 0, 0), at(r, 0, 2)]).toEqual([8, 8, [255, 255, 255, 255], [255, 0, 0, 255]])
})
