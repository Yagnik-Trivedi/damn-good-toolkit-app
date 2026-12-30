import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('darkens corners but not the middle', async () => {
  const r = await edit('vignette', paint(41, 41, () => [200, 200, 200]), { strength: 100 })
  expect(at(r, 20, 20)[0]).toBe(200)
  expect(at(r, 0, 0)[0]).toBeLessThan(40)
})
