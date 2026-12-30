import { expect, it } from 'vitest'
import { encode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { png, quarters } from './helpers'
import { open } from './pdfHelpers'

const jpg = async (w: number, h: number) => ({ name: 'a.jpg', bytes: await encode(quarters(w, h), 'jpg', 90) })
const sizes = async (o?: object) => {
  const [out] = await runTool('images-to-pdf', [await jpg(40, 20), await png(quarters(20, 40))], o)
  return (await open(out)).getPages().map((p) => [p.getWidth(), p.getHeight()].map(Math.round))
}

it('sizes pages to the images or to paper', async () => {
  expect(await sizes()).toEqual([[30, 15], [15, 30]])
  expect(await sizes({ margin: 10 })).toEqual([[50, 35], [35, 50]])
  expect(await sizes({ size: 'a4' })).toEqual([[842, 595], [595, 842]])
})

it('keeps jpg quality untouched unless asked to compress', async () => {
  const input = await jpg(200, 200)
  const [out] = await runTool('images-to-pdf', [input])
  expect(Buffer.from(out.bytes).includes(Buffer.from(input.bytes))).toBe(true)
  const [small] = await runTool('images-to-pdf', [input], { compress: true })
  expect(small.bytes.length).toBeLessThan(out.bytes.length)
})
