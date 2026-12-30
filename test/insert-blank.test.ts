import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('matches the size of the page before', async () => {
  expect(await pageWidths((await runTool('insert-blank', [await makePdf(3)], { pages: '1,3' }))[0])).toEqual([101, 101, 102, 103, 103])
})
