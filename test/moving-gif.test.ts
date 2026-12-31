import { expect, it } from 'vitest'
import { decodeGif, encodeGif } from '../src/engine/gif'
import { runTool } from '../src/engine/run'
import { at, paint, str } from './helpers'

// A dot that moves over a still background.
const gif = () => ({ name: 'a.gif', bytes: encodeGif([0, 10, 20].map((n) => ({ delay: 50, image: paint(40, 20, (x, y) => (x >= n && x < n + 5 && y < 5 ? [255, 0, 0] : [x * 6, y * 12, 120])) }))) })
const dots = (bytes: any) => [...decodeGif(bytes)].map((f) => [0, 10, 20].map((x) => at(f.image, x + 2, 2)[0] > 200))
const moving = [[true, false, false], [false, true, false], [false, false, true]]

it('keeps still parts and movement', () => expect(dots(gif().bytes)).toEqual(moving))
it.each([['compress', {}], ['grayscale', {}], ['strip-metadata', {}], ['resize', { longest: 20 }]])('%s keeps every frame', async (tool, options) => {
  const [out] = await runTool(tool, [gif()], options)
  const frames = [...decodeGif(out.bytes)]
  expect([out.name.endsWith('.gif'), frames.length, frames[0].delay]).toEqual([true, 3, 50])
  if (tool === 'strip-metadata') expect(dots(out.bytes)).toEqual(moving)
})
it('removes comments from a gif', async () => {
  const { bytes } = gif()
  const head = 13 + 3 * 2 ** ((bytes[10] & 7) + 1) * (bytes[10] >> 7)
  const dirty = new Uint8Array([...bytes.slice(0, head), 0x21, 0xfe, 6, ...[...'SECRET'].map((c) => c.charCodeAt(0)), 0, ...bytes.slice(head)])
  const [out] = await runTool('strip-metadata', [{ name: 'a.gif', bytes: dirty }])
  expect(str(out.bytes)).not.toContain('SECRET')
  expect(out.bytes).toEqual(bytes)
})

it('keeps a small coloured detail in a large GIF', () => {
  const image = paint(420, 300, (x, y) => (x >= 200 && x < 212 && y >= 100 && y < 112 ? [255, 0, 0] : [x % 251, y % 256, 120]))
  const [{ image: made }] = [...decodeGif(encodeGif([{ image, delay: 100 }]))]
  const [r, g, b] = made.data.subarray((106 * 420 + 206) * 4)
  expect(r > 225 && g < 40 && b < 40, `${r} ${g} ${b}`).toBe(true)
})
