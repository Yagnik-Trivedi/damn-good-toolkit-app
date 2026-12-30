import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open } from './pdfHelpers'

it('adds to the existing rotation', async () => {
  const once = await runTool('rotate-pages', [await makePdf(2)], { angle: '270', pages: '2' })
  const twice = await open((await runTool('rotate-pages', once, { angle: '180' }))[0])
  expect(twice.getPages().map((p) => p.getRotation().angle)).toEqual([180, 90])
})
