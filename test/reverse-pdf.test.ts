import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('reverses', async () => {
  expect(await pageWidths((await runTool('reverse-pdf', [await makePdf(3)]))[0])).toEqual([103, 102, 101])
})
