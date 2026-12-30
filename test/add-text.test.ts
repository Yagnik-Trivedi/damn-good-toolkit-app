import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, textOf } from './pdfHelpers'

it('adds text to the chosen page only', async () => {
  const [out] = await runTool('add-text', [await makePdf(2)], { text: 'Paid', pages: '2' })
  expect(await textOf(out)).toEqual(['one', 'two Paid'])
})
