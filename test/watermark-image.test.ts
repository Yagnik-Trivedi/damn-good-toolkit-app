import { expect, it } from 'vitest'
import type { Raster } from '../src/engine/types'
import { edit, paint } from './helpers'

const changed = (r: Raster, right: boolean) => {
  let n = 0
  for (let i = 0; i < r.width * r.height; i++) if (r.data[i * 4] > 60 && i % r.width >= r.width / 2 === right) n++
  return n
}

it('writes in the corner, or all over', async () => {
  const dark = () => paint(300, 200, () => [20, 20, 20])
  const corner = await edit('watermark-image', dark(), { text: 'Asha', size: 10 })
  expect(changed(corner, true)).toBeGreaterThan(50)
  expect(changed(corner, false)).toBe(0)
  const all = await edit('watermark-image', dark(), { text: 'Asha', size: 10, position: 'repeat' })
  expect(changed(all, false)).toBeGreaterThan(200)
})
