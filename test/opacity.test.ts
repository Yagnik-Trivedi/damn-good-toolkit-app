import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('scales existing transparency', async () => {
  expect(at(await edit('opacity', paint(2, 2, () => [9, 9, 9, 200])), 0, 0)[3]).toBe(100)
})
