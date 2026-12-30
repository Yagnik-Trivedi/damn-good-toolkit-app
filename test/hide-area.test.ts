import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

const noisy = () => paint(64, 64, (x, y) => [(x * 37 + y * 91) % 256, 0, 0])

it('covers only the chosen area', async () => {
  const r = await edit('hide-area', noisy())
  expect(at(r, 32, 32)).toEqual([0, 0, 0, 255])
  expect(at(r, 2, 2)).toEqual(at(noisy(), 2, 2))
})

it('flattens detail inside each block', async () => {
  const r = await edit('hide-area', noisy(), { style: 'pixels' })
  expect(at(r, 16, 16)).toEqual(at(r, 23, 23))
})
