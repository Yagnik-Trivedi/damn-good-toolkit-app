import { expect, it } from 'vitest'
import { encode, resize } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { paint, png, str } from './helpers'

it('spots a resized jpg copy but keeps a different photo', async () => {
  const a = paint(180, 160, (x, y) => [Math.abs(Math.sin(x / 20) * 255), y, 90])
  const b = paint(180, 160, (x, y) => [y, Math.abs(Math.cos(x / 13) * 255), x])
  const copy = { name: 'copy.jpg', bytes: await encode(await resize(a, 90, 80), 'jpg', 60) }
  const out = await runTool('find-duplicates', [await png(a), copy, await png(b, 'b.png')])
  expect(out.map((f) => f.name)).toEqual(['a.png', 'b.png', 'duplicates.txt'])
  expect(str(out[2].bytes)).toBe('copy.jpg looks the same as a.png\n')
})
