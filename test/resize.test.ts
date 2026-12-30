import { expect, it } from 'vitest'
import { edit, quarters } from './helpers'

it('resizes by longest side, percentage and one exact side', async () => {
  const size = async (o: object) => {
    const r = await edit('resize', quarters(80, 40), o)
    return [r.width, r.height]
  }
  expect(await size({ longest: 20 })).toEqual([20, 10])
  expect(await size({ longest: 200 })).toEqual([80, 40])
  expect(await size({ longest: 160, enlarge: true })).toEqual([160, 80])
  expect(await size({ by: 'percent', percent: 25 })).toEqual([20, 10])
  expect(await size({ by: 'exact', height: 10 })).toEqual([20, 10])
})
