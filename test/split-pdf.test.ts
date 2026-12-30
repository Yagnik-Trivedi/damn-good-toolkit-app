import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('splits by count and by ranges', async () => {
  const file = await makePdf(5)
  const every = await runTool('split-pdf', [file], { every: 2 })
  expect(await Promise.all(every.map(pageWidths))).toEqual([[101, 102], [103, 104], [105]])
  const ranges = await runTool('split-pdf', [file], { by: 'ranges', ranges: '1-2, 5' })
  expect(ranges.map((f) => f.name)).toEqual(['doc-1.pdf', 'doc-2.pdf'])
  expect(await Promise.all(ranges.map(pageWidths))).toEqual([[101, 102], [105]])
})
