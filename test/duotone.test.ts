import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

it('maps black and white to the chosen colours', async () => {
  const r = await edit('duotone', paint(2, 1, (x) => (x ? [255, 255, 255] : [0, 0, 0])), { dark: '#102030', light: '#ff8800' })
  expect([at(r, 0, 0), at(r, 1, 0)]).toEqual([[16, 32, 48, 255], [255, 136, 0, 255]])
})
