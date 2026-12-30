import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import type { FileData, Raster } from '../src/engine/types'
import { makePdf } from './pdfHelpers'

/** The box around coloured pixels, as percentages of the page. */
function inkBox(r: Raster) {
  let [x0, y0, x1, y1] = [r.width, r.height, 0, 0]
  for (let y = 0; y < r.height; y++)
    for (let x = 0; x < r.width; x++) {
      const i = (y * r.width + x) * 4
      if (r.data[i] - r.data[i + 2] < 100) continue
      ;[x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)]
    }
  return [x0 / r.width, y0 / r.height, x1 / r.width, y1 / r.height].map((v) => Math.round(v * 100))
}
const look = async (file: FileData) => inkBox(await decode((await runTool('pdf-to-images', [file], { format: 'png' }))[0]))

it('puts Gujarati where Latin text would go, on every rotation', async () => {
  for (const angle of ['', '90', '180', '270']) {
    const pdf = angle ? await runTool('rotate-pages', [await makePdf(1)], { angle }) : [await makePdf(1)]
    for (const text of ['Name', 'નામ']) {
      const [left, top, right, bottom] = await look((await runTool('add-text', pdf, { text, x: 20, y: 20, size: 14, color: '#ff0000' }))[0])
      expect([angle, text, Math.abs(left - 20) <= 4, Math.abs(top - 21) <= 6]).toEqual([angle, text, true, true])
      expect(right - left).toBeGreaterThan(8)
      expect(bottom - top).toBeLessThan(25)
    }
  }
})

it('centres a slanted watermark in any script', async () => {
  for (const text of ['DRAFT', 'ગુપ્ત']) {
    const [left, top, right, bottom] = await look((await runTool('watermark-pdf', [await makePdf(1)], { text, color: '#ff0000', opacity: 100 }))[0])
    expect([text, Math.abs(left + right - 100) < 14, Math.abs(top + bottom - 100) < 14]).toEqual([text, true, true])
  }
})
