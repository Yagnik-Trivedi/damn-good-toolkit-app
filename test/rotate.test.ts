import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('turns the right way', async () => {
  const corner = async (angle: string) => {
    const r = await edit('rotate', quarters(8, 4), { angle })
    return [r.width, r.height, ...at(r, 0, 0).slice(0, 3)]
  }
  expect(await corner('90')).toEqual([4, 8, 0, 0, 255])
  expect(await corner('270')).toEqual([4, 8, 0, 255, 0])
  expect(await corner('180')).toEqual([8, 4, 255, 255, 255])
})
