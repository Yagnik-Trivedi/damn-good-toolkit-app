import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('alternates pages and keeps extras', async () => {
  const [out] = await runTool('interleave-pdf', [await makePdf(3), await makePdf(2)])
  expect(await pageWidths(out)).toEqual([101, 102, 102, 101, 103])
  await expect(runTool('interleave-pdf', [await makePdf(1)])).rejects.toThrow('exactly two')
})
