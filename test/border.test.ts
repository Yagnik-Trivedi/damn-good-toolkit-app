import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('grows the image on every side', async () => {
  const r = await edit('border', quarters(8, 4), { size: 3, color: '#102030' })
  expect([r.width, r.height, at(r, 0, 0), at(r, 3, 3)]).toEqual([14, 10, [16, 32, 48, 255], [255, 0, 0, 255]])
})
