import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('keeps chosen pages in the chosen order', async () => {
  const [out] = await runTool('extract-pages', [await makePdf(5)], { pages: '4, 1-2' })
  expect(await pageWidths(out)).toEqual([104, 101, 102])
})
