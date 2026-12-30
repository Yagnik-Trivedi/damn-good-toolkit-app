import { PDFDocument, rgb } from 'pdf-lib'
import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import type { Bytes } from '../src/engine/types'
import { at } from './helpers'
import { makePdf } from './pdfHelpers'

it('draws pages the right size and way up', async () => {
  const doc = await PDFDocument.create()
  doc.addPage([72, 144]).drawRectangle({ x: 0, y: 72, width: 72, height: 72, color: rgb(1, 0, 0) })
  const file = { name: 'a.pdf', bytes: (await doc.save()) as Bytes }
  const image = await decode((await runTool('pdf-to-images', [file], { format: 'png', dpi: '96' }))[0])
  expect([image.width, image.height, at(image, 48, 20), at(image, 48, 170)]).toEqual([96, 192, [255, 0, 0, 255], [255, 255, 255, 255]])
})

it('draws text with built-in fonts', async () => {
  const [out] = await runTool('pdf-to-images', [await makePdf(1)], { format: 'png' })
  const image = await decode(out)
  expect(image.data.filter((v, i) => i % 4 === 0 && v < 80).length).toBeGreaterThan(20)
})

it('saves only the chosen pages', async () => {
  const out = await runTool('pdf-to-images', [await makePdf(3)], { pages: '1,3' })
  expect(out.map((f) => f.name)).toEqual(['doc-1.jpg', 'doc-3.jpg'])
})
