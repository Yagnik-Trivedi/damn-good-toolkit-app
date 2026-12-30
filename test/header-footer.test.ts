import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, textOf } from './pdfHelpers'

it('adds both to the chosen pages', async () => {
  const [out] = await runTool('header-footer', [await makePdf(2)], { header: 'Top', footer: 'End', pages: '1' })
  expect((await textOf(out)).map((t) => t.split(' ').sort())).toEqual([['End', 'Top', 'one'], ['two']])
  await expect(runTool('header-footer', [await makePdf(1)])).rejects.toThrow('Enter a header')
})
