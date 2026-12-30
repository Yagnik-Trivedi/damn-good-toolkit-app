import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('makes channels equal', async () => {
  const [r, g, b] = at(await edit('grayscale', paint(4, 4, () => [100, 150, 200])), 0, 0)
  expect([r, g, b]).toEqual([141, 141, 141])
})
