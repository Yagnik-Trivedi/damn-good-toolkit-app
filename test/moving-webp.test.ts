import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { movie, moves } from '../src/engine/codecs'
import { encodeGif } from '../src/engine/gif'
import { runTool } from '../src/engine/run'
import { at, paint } from './helpers'

// A red block that moves over nothing, made by another program.
const sticker = { name: 'a.webp', bytes: new Uint8Array(readFileSync('test/moving.webp')) }
const gif = { name: 'a.gif', bytes: encodeGif([0, 10, 20].map((n) => ({ delay: 50, image: paint(41, 21, (x) => (x >= n && x < n + 9 ? [255, 0, 0] : [0, 0, 255])) }))) }
/** In which frames each of these places is red and solid. */
const red = async (bytes: any, xs: number[], y: number) => (await movie(bytes))!.map((f) => xs.map((x) => { const [r, , b, a] = at(f.image, x, y); return r > 200 && b < 60 && a > 200 }))
const steps = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, k) => i === k))

it('reads a moving WebP from another program', async () => {
  expect(await red(sticker.bytes, [5, 17, 29, 41], 15)).toEqual(steps(4))
  expect((await movie(sticker.bytes))!.map((f) => f.delay)).toEqual([80, 80, 80, 80])
})
it('turns a moving GIF into a moving WebP and back', async () => {
  const [webp] = await runTool('convert', [gif], { format: 'webp' })
  expect([webp.name, webp.note, await red(webp.bytes, [4, 14, 24], 10)]).toEqual(['a.webp', undefined, steps(3)])
  const [back] = await runTool('convert', [webp], { format: 'gif' })
  expect([await red(back.bytes, [4, 14, 24], 10), (await movie(back.bytes))![0].delay]).toEqual([steps(3), 50])
})
it.each([['compress', {}], ['grayscale', {}], ['resize', { longest: 30 }], ['strip-metadata', {}], ['upscale', { method: 'quick' }]])('%s keeps a WebP moving', async (tool, options) => {
  const [out] = await runTool(tool, [sticker], options)
  expect((await movie(out.bytes))?.length).toBe(4)
})
it('says so when the movement is lost', async () => {
  const [out] = await runTool('convert', [gif], { format: 'jpg' })
  expect([moves(out.bytes), out.note]).toEqual([false, expect.stringContaining('Only the first picture')])
})
