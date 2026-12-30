import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('clears the corners and keeps the middle and edges', async () => {
  const r = await edit('round-corners', quarters(40, 40), { radius: 50 })
  expect([at(r, 0, 0)[3], at(r, 39, 39)[3], at(r, 20, 20)[3], at(r, 20, 0)[3]]).toEqual([0, 0, 255, 255])
})
