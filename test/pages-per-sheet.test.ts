import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, textOf } from './pdfHelpers'

it('fills sheets in reading order', async () => {
  const [out] = await runTool('pages-per-sheet', [await makePdf(5)], { count: '4' })
  expect(await textOf(out)).toEqual(['one two three four', 'five'])
})
