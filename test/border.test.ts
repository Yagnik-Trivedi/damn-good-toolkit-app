import { expect, it } from 'vitest'
import { at, edit, paint, quarters } from './helpers'

it('grows the image on every side', async () => {
  const r = await edit('border', quarters(8, 4), { width: 50, color: '#102030' })
  expect([r.width, r.height, at(r, 0, 0), at(r, 2, 2)]).toEqual([12, 8, [16, 32, 48, 255], [255, 0, 0, 255]])
})

it('draws every type of frame around an untouched photo', async () => {
  const photo = paint(60, 40, () => [200, 10, 10])
  const make = (style: string) => edit('border', photo, { style, width: 30, color: '#ffffff', line: '#000000' })
  const [double, rounded, instant, shadow, blur] = await Promise.all(['double', 'rounded', 'instant', 'shadow', 'blur'].map(make))
  for (const r of [double, rounded, instant, shadow, blur]) expect([r.width, at(r, 42, 32)]).toEqual([84, [200, 10, 10, 255]])
  expect([at(double, 1, 30), at(double, 6, 30), at(double, 10, 30)].map((c) => c[0])).toEqual([255, 0, 255])
  expect(at(rounded, 12, 12)).toEqual([255, 255, 255, 255])
  expect([double.height, instant.height]).toEqual([64, 100])
  expect(at(shadow, 42, 54)[0]).toBeLessThan(at(shadow, 42, 63)[0])
  expect(at(blur, 2, 2)[0]).toBeGreaterThan(190)
})
