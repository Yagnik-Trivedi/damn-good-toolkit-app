import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, pageWidths } from './pdfHelpers'

it('locks the file, and the right password opens it again', async () => {
  const locked = await runTool('protect-pdf', [await makePdf(2)], { password: 'p@ss word' })
  await expect(runTool('reverse-pdf', locked)).rejects.toThrow('has a password')
  await expect(runTool('unlock-pdf', locked, { password: 'wrong' })).rejects.toThrow('Wrong password')
  const [open] = await runTool('unlock-pdf', locked, { password: 'p@ss word' })
  expect(await pageWidths(open)).toEqual([101, 102])
})
