import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at } from './helpers'
import { makePdf, pageWidths, textOf } from './pdfHelpers'

it('removes the words themselves, not just their look', async () => {
  const [out] = await runTool('redact-pdf', [await makePdf(3)], { areas: '2: 0, 40, 100, 20' })
  expect(await textOf(out)).toEqual(['one', '', 'three'])
  expect(await pageWidths(out)).toEqual([101, 102, 103])
  const image = await decode((await runTool('pdf-to-images', [out], { pages: '2', format: 'png' }))[0])
  expect(at(image, 60, image.height >> 1)[0]).toBeLessThan(10)
  expect(at(image, 60, 10)[0]).toBeGreaterThan(245)
})

it('refuses unclear areas instead of guessing', async () => {
  for (const areas of ['5: 1,1,1,1', '1: 1,1,1', '1: a,1,1,1', '1: 1,1,0,5', ';']) await expect(runTool('redact-pdf', [await makePdf(1)], { areas })).rejects.toThrow()
})
