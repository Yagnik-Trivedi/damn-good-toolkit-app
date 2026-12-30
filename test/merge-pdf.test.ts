import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('joins files in order', async () => {
  const [out] = await runTool('merge-pdf', [await makePdf(2), await makePdf(1), await makePdf(3)])
  expect(await pageWidths(out)).toEqual([101, 102, 101, 101, 102, 103])
})

it('names the file that is broken', async () => {
  const bad = { name: 'bad.pdf', bytes: new TextEncoder().encode('nope') }
  await expect(runTool('merge-pdf', [await makePdf(1), bad])).rejects.toThrow('bad.pdf could not be read')
})
