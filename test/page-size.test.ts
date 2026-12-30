import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open, textOf } from './pdfHelpers'

it('keeps orientation and content', async () => {
  const [out] = await runTool('page-size', [await makePdf(2)])
  expect((await open(out)).getPages().map((p) => [Math.round(p.getWidth()), Math.round(p.getHeight())])).toEqual([[595, 842], [595, 842]])
  expect(await textOf(out)).toEqual(['one', 'two'])
  const wide = await runTool('rotate-pages', [await makePdf(1)])
  expect((await open((await runTool('page-size', wide))[0])).getPage(0).getWidth()).toBeCloseTo(841.89)
})
