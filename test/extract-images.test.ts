import { expect, it } from 'vitest'
import { decode, encode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, png, quarters } from './helpers'
import { makePdf } from './pdfHelpers'

it('returns the original jpg and rebuilds png pixels', async () => {
  const jpg = { name: 'a.jpg', bytes: await encode(quarters(40, 20), 'jpg') }
  const pdf = await runTool('images-to-pdf', [jpg, await png(quarters(8, 4))])
  const out = await runTool('extract-images', pdf)
  expect(out.map((f) => f.name.split('.')[1])).toEqual(['jpg', 'png'])
  expect(out[0].bytes).toEqual(jpg.bytes)
  expect(at(await decode(out[1]), 0, 3)).toEqual([0, 0, 255, 255])
})

it('says so when there are none', async () => {
  await expect(runTool('extract-images', [await makePdf(1)])).rejects.toThrow('no images')
})
