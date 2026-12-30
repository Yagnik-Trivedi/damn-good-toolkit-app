import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, png, quarters } from './helpers'

it('makes a three-size ico and square pngs', async () => {
  const out = await runTool('favicon', [await png(quarters(60, 30))])
  expect(new DataView(out[0].bytes.buffer).getUint16(4, true)).toBe(3)
  const icon = await decode(out[3])
  expect([icon.width, icon.height, at(icon, 0, 0)[3], at(icon, 100, 200)[3]]).toEqual([512, 512, 0, 255])
})
