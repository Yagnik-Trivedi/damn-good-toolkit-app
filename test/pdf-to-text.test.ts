import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { png, quarters, str } from './helpers'
import { makePdf } from './pdfHelpers'

it('reads every page in order', async () => {
  expect(str((await runTool('pdf-to-text', [await makePdf(2)]))[0].bytes)).toBe('one\n\ntwo\n')
  expect(str((await runTool('pdf-to-text', [await makePdf(1)], { marks: true }))[0].bytes)).toBe('--- Page 1 ---\none\n')
})

it('explains scans and locked files', async () => {
  await expect(runTool('pdf-to-text', await runTool('images-to-pdf', [await png(quarters())]))).rejects.toThrow('probably a scan')
  await expect(runTool('pdf-to-text', await runTool('protect-pdf', [await makePdf(1)], { password: 'x' }))).rejects.toThrow('has a password')
})
