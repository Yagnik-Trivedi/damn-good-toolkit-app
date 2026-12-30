import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, textOf } from './pdfHelpers'

it('writes on the chosen pages', async () => {
  const [out] = await runTool('watermark-pdf', [await makePdf(2)], { text: 'DRAFT', pages: '2' })
  expect(await textOf(out)).toEqual(['one', expect.stringContaining('DRAFT')])
})
