import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, paint, png } from './helpers'

it('makes a single photo and a print sheet', async () => {
  const input = await png(paint(60, 90, () => [0, 0, 255]))
  const one = await decode((await runTool('passport-photo', [input], { sheet: false }))[0])
  expect([one.width, one.height]).toEqual([413, 531])
  for (const size of ['35x45', '51x51', '50x70']) {
    const sheet = await decode((await runTool('passport-photo', [input], { size }))[0])
    expect([sheet.width, sheet.height]).toEqual([1800, 1200])
    expect(at(sheet, 2, 2)[0]).toBeGreaterThan(250)
  }
})

it('stores the print size', async () => {
  const [out] = await runTool('passport-photo', [await png(paint(60, 80, () => [200, 100, 50]))], { sheet: false })
  expect([...out.bytes.slice(13, 18)]).toEqual([1, 1, 44, 1, 44]) // 300 dots per inch
})
