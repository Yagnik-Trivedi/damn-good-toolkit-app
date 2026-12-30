import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('grows to fit and turns clockwise', async () => {
  const r = await edit('tilt', quarters(40, 40), { angle: 45, color: '#000000' })
  expect(r.width).toBe(57)
  expect(at(r, 0, 0)).toEqual([0, 0, 0, 255])
  expect(at(r, 28, 10)).toEqual([255, 0, 0, 255]) // top-left moves to the top
})
