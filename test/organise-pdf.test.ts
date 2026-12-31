import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open, pageWidths } from './pdfHelpers'

it('reorders, repeats and rotates by original page number', async () => {
  const [out] = await runTool('organise-pdf', [await makePdf(3)], { order: '3,1,3', turns: '3:90' })
  expect(await pageWidths(out)).toEqual([103, 101, 103])
  expect((await open(out)).getPages().map((p) => p.getRotation().angle)).toEqual([90, 0, 90])
  await expect(runTool('organise-pdf', [await makePdf(1)], { turns: '1:45' })).rejects.toThrow('2:90')
})

it('adds blank pages the size of the page before', async () => {
  const [out] = await runTool('organise-pdf', [await makePdf(2)], { order: 'blank, 2, blank, 1' })
  expect(await pageWidths(out)).toEqual([102, 102, 102, 101])
  await expect(runTool('organise-pdf', [await makePdf(2)], { order: '1,,2' })).rejects.toThrow('not a page range')
})
