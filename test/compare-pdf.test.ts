import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { str } from './helpers'
import { makePdf } from './pdfHelpers'

it('marks additions and removals, and lists every page', async () => {
  const old = await makePdf(2)
  const [changed] = await runTool('add-text', [await makePdf(3)], { text: 'NEW', pages: '2', y: 10 })
  const [pdf, report] = await runTool('compare-pdf', [old, changed])
  expect(str(report.bytes).split('\n').slice(2, 5)).toEqual(['Page 1: the same', 'Page 2: changed', 'Page 3: only in the new file'])
  const count = async (file: typeof pdf, red: boolean) => {
    const { data } = await decode((await runTool('pdf-to-images', [file], { format: 'png' }))[0])
    return data.filter((v, i) => i % 4 === (red ? 0 : 1) && v - data[red ? i + 1 : i - 1] > 80).length
  }
  expect([(await count(pdf, false)) > 20, await count(pdf, true)]).toEqual([true, 0])
  const [back] = await runTool('compare-pdf', [changed, old])
  expect(await count(back, true)).toBeGreaterThan(20)
})

it('returns only a report when nothing changed', async () => {
  expect((await runTool('compare-pdf', [await makePdf(1), await makePdf(1)])).map((f) => f.name)).toEqual(['comparison.txt'])
})
