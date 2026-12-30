import { expect, it } from 'vitest'
import { decode, encode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { paint } from './helpers'

const photo = async () => {
  const image = paint(600, 400, (x, y) => [(x * y) % 256, (x * 3) % 256, y % 256])
  return runTool('images-to-pdf', [{ name: 'a.jpg', bytes: await encode(image, 'jpg', 95) }])
}

it('shrinks photos and still draws the page', async () => {
  const input = await photo()
  const [out] = await runTool('compress-pdf', input, { quality: 40, longest: 300 })
  expect(out.bytes.length).toBeLessThan(input[0].bytes.length / 3)
  const images = await runTool('extract-images', [out])
  const back = await decode(images[0])
  expect([back.width, back.height]).toEqual([300, 200])
})

it('never returns a bigger file', async () => {
  const once = await runTool('compress-pdf', await photo(), { quality: 20 })
  const twice = await runTool('compress-pdf', once, { quality: 95 })
  expect(twice[0].bytes.length).toBeLessThanOrEqual(once[0].bytes.length)
})
