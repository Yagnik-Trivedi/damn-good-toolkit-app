import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { encodeGif } from '../src/engine/gif'
import { runTool } from '../src/engine/run'
import { at, paint } from './helpers'

it('saves each frame in order', async () => {
  const frame = (c: number[]) => ({ image: paint(8, 8, () => c), delay: 100 })
  const out = await runTool('gif-frames', [{ name: 'cat.gif', bytes: encodeGif([frame([255, 0, 0]), frame([0, 0, 255])]) }])
  expect(out.map((f) => f.name)).toEqual(['cat-001.png', 'cat-002.png'])
  expect(at(await decode(out[1]), 0, 0)).toEqual([0, 0, 255, 255])
})
