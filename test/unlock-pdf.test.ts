import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('leaves a file without a password readable', async () => {
  expect(await pageWidths((await runTool('unlock-pdf', [await makePdf(2)]))[0])).toEqual([101, 102])
})
