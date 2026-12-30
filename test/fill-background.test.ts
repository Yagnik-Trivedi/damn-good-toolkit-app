import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('fills only the see-through parts', async () => {
  const r = await edit('fill-background', paint(2, 1, (x) => [255, 0, 0, x * 255]), { color: '#00ff00' })
  expect([at(r, 0, 0), at(r, 1, 0)]).toEqual([[0, 255, 0, 255], [255, 0, 0, 255]])
})
