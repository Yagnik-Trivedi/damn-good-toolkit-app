import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('inverts colour but not transparency', async () => {
  expect(at(await edit('invert', paint(4, 4, () => [100, 150, 200, 128])), 0, 0)).toEqual([155, 105, 55, 128])
})
