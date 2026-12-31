import { expect, it } from 'vitest'
import { encode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { paint } from './helpers'

const photo = () => paint(256, 256, (x, y) => [(x * y) % 256, (x * 7 + y * 3) % 256, (x ^ y) % 256])
const jpg = async (q: number) => ({ name: 'a.jpg', bytes: await encode(photo(), 'jpg', q) })

it('makes the file smaller', async () => {
  const input = await jpg(95)
  const [out] = await runTool('compress', [input], { quality: 40 })
  expect(out.name).toBe('a-compressed.jpg')
  expect(out.bytes.length).toBeLessThan(input.bytes.length / 2)
})

it('stays under the target size', async () => {
  for (const target of [30, 5, 1]) {
    const [out] = await runTool('compress', [await jpg(95)], { quality: 90, target })
    expect(out.bytes.length).toBeLessThanOrEqual(target * 1000)
  }
})

it('returns the original when it is already smaller', async () => {
  const input = await jpg(20)
  expect((await runTool('compress', [input], { quality: 95 }))[0]).toBe(input)
})

it('warns about a half downloaded photo', async () => {
  const { name, bytes } = await jpg(95)
  expect((await runTool('compress', [{ name, bytes }]))[0].note).toBeUndefined()
  expect((await runTool('compress', [{ name, bytes: bytes.slice(0, bytes.length / 2) }]))[0].note).toMatch(/half downloaded/)
})
