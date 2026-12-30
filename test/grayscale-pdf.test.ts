import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, paint, png } from './helpers'

it('removes colour and keeps the page size', async () => {
  const pdf = await runTool('images-to-pdf', [await png(paint(80, 40, () => [255, 0, 0]))])
  const out = await runTool('grayscale-pdf', pdf)
  const image = await decode((await runTool('pdf-to-images', out, { dpi: '96', format: 'png' }))[0])
  expect([image.width, image.height]).toEqual([80, 40])
  const [r, g, b] = at(image, 40, 20)
  expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(4)
  expect(Math.abs(r - 76)).toBeLessThan(5)
})
