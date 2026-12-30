import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open } from './pdfHelpers'

it('sets new details and drops the old ones', async () => {
  const doc = await open(await makePdf(1))
  doc.setAuthor('Old Name')
  const file = { name: 'a.pdf', bytes: (await doc.save()) as never }
  const out = await open((await runTool('pdf-details', [file], { title: 'Report' }))[0])
  expect([out.getTitle(), out.getAuthor()]).toEqual(['Report', undefined])
})
