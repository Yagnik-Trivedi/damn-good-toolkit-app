import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at } from './helpers'
import { makePdf } from './pdfHelpers'

it('draws where the pen went, on every rotation', async () => {
  for (const angle of ['90', '180', '270', '']) {
    const pdf = angle ? await runTool('rotate-pages', [await makePdf(1)], { angle }) : [await makePdf(1)]
    const out = await runTool('draw-pdf', pdf, { strokes: '1: 10 20, 30 20, 50 20; 1: 80 80', color: '#ff0000', width: 6 })
    const r = await decode((await runTool('pdf-to-images', out, { format: 'png' }))[0])
    const look = (x: number, y: number) => at(r, Math.round((r.width * x) / 100), Math.round((r.height * y) / 100)).slice(0, 3)
    expect([angle, look(30, 20), look(80, 80), look(70, 20)]).toEqual([angle, [255, 0, 0], [255, 0, 0], [255, 255, 255]])
  }
})

it('explains bad input', async () => {
  const pdf = [await makePdf(1)]
  await expect(runTool('draw-pdf', pdf, { strokes: '1: 10' })).rejects.toThrow('should be page')
  await expect(runTool('draw-pdf', pdf, { strokes: '4: 1 1, 2 2' })).rejects.toThrow('Page 4 does not exist')
})
