import { strFromU8, unzipSync } from 'fflate'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import type { Bytes } from '../src/engine/types'

it('keeps paragraphs, bold and sizes', async () => {
  const doc = await PDFDocument.create()
  const [font, bold] = await Promise.all([doc.embedFont(StandardFonts.Helvetica), doc.embedFont(StandardFonts.HelveticaBold)])
  const page = doc.addPage([300, 400])
  page.drawText('Title <1>', { x: 20, y: 350, size: 20, font: bold })
  page.drawText('A long first line of the para-', { x: 20, y: 300, size: 12, font })
  page.drawText('graph that goes on here.', { x: 20, y: 285, size: 12, font })
  page.drawText('Another one.', { x: 20, y: 240, size: 12, font })
  doc.addPage([300, 400]).drawText('Page two', { x: 20, y: 300, size: 12, font })
  const [out] = await runTool('pdf-to-word', [{ name: 'a.pdf', bytes: (await doc.save()) as Bytes }])
  const xml = strFromU8(unzipSync(out.bytes)['word/document.xml'])
  const paragraphs = [...xml.matchAll(/<w:p>.*?<\/w:p>/g)].map(([p]) => p)
  expect([out.name, ...paragraphs.map((p) => [...p.matchAll(/<w:t[^>]*>(.*?)<\/w:t>/g)].map((m) => m[1]).join(''))]).toEqual([
    'a.docx', 'Title &lt;1&gt;', 'A long first line of the paragraph that goes on here.', 'Another one.', 'Page two',
  ])
  expect(paragraphs[0]).toMatch(/<w:b\/>.*w:val="40"/)
  expect(paragraphs.map((p) => p.includes('pageBreakBefore'))).toEqual([false, false, false, true])
})
