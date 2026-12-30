import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('snaps colours to the levels', async () => {
  expect(at(await edit('posterize', paint(4, 4, () => [100, 150, 200]), { levels: 2 }), 0, 0)).toEqual([0, 255, 255, 255])
})
