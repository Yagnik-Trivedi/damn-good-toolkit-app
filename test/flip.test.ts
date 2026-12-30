import { expect, it } from 'vitest'
import { at, edit, quarters } from './helpers'

it('mirrors in both directions', async () => {
  expect(at(await edit('flip', quarters()), 0, 0)).toEqual([0, 255, 0, 255])
  expect(at(await edit('flip', quarters(), { direction: 'vertical' }), 0, 0)).toEqual([0, 0, 255, 255])
})
