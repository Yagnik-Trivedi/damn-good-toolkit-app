import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open, pageWidths } from './pdfHelpers'

it('recovers a file with its index cut off', async () => {
  const doc = await open(await makePdf(3))
  const bytes = (await doc.save({ useObjectStreams: false })).slice(0, -150) as never
  expect(await pageWidths((await runTool('repair-pdf', [{ name: 'a.pdf', bytes }]))[0])).toEqual([101, 102, 103])
})

it('says when nothing can be saved', async () => {
  await expect(runTool('repair-pdf', [{ name: 'a.pdf', bytes: new Uint8Array([1, 2, 3]) }])).rejects.toThrow('too damaged')
})
