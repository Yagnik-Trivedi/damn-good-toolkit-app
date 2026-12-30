import { expect, it } from 'vitest'
import { at, edit, paint } from './helpers'

const sky = (x: number, y: number) => [x, 100 + y / 2, 200]
const box = { x: 25, y: 25, width: 50, height: 50 }
const marked = () => paint(200, 200, (x, y) => (x > 70 && x < 130 && y > 90 && y < 110 ? [255, 255, 255] : sky(x, y)))

it('fills the area to match what surrounds it', async () => {
  const r = await edit('erase-mark', marked(), box)
  for (const [x, y] of [[60, 60], [100, 100], [140, 140]]) sky(x, y).forEach((v, c) => expect(Math.abs(at(r, x, y)[c] - v)).toBeLessThan(12))
  expect(at(r, 10, 10)).toEqual([...sky(10, 10), 255])
})

it('can remove only the mark and keep the rest of the area', async () => {
  const r = await edit('erase-mark', marked(), { ...box, only: 'color', color: '#ffffff' })
  expect(at(r, 55, 55)).toEqual(at(marked(), 55, 55))
  sky(100, 100).forEach((v, c) => expect(Math.abs(at(r, 100, 100)[c] - v)).toBeLessThan(12))
})

it('needs something to fill from', async () => {
  await expect(edit('erase-mark', marked(), { x: 0, y: 0, width: 100, height: 100 })).rejects.toThrow('outside the area')
})
