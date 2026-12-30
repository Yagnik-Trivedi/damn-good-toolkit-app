import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('drops pages but never all of them', async () => {
  const file = await makePdf(4)
  expect(await pageWidths((await runTool('delete-pages', [file], { pages: '2-3' }))[0])).toEqual([101, 104])
  await expect(runTool('delete-pages', [file], { pages: '1-' })).rejects.toThrow('No pages would be left')
})
