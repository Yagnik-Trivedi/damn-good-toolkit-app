import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, textOf } from './pdfHelpers'

it('numbers the chosen pages in order', async () => {
  const [out] = await runTool('page-numbers', [await makePdf(3)], { format: 'P {n}/{total}', pages: '2-3' })
  expect(await textOf(out)).toEqual(['one', 'two P 1/2', 'three P 2/2'])
})

it('explains unsupported letters', async () => {
  await expect(runTool('page-numbers', [await makePdf(1)], { format: 'પાનું {n}' })).rejects.toThrow('not supported')
})
