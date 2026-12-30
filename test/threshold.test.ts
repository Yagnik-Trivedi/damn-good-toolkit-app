import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('splits at the cut-off', async () => {
  expect(at(await edit('threshold', paint(4, 4, () => [100, 150, 200])), 0, 0)[0]).toBe(255)
  expect(at(await edit('threshold', paint(4, 4, () => [100, 150, 200]), { level: 200 }), 0, 0)[0]).toBe(0)
})
