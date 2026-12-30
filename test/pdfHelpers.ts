import { PDFDocument, StandardFonts } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { Bytes, FileData } from '../src/engine/types'

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six']

/** Page n is 100+n wide and says its number in words, so any mix-up shows. */
export async function makePdf(pages: number): Promise<FileData> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= pages; i++) doc.addPage([100 + i, 200]).drawText(WORDS[i - 1], { x: 20, y: 100, size: 12, font })
  return { name: 'doc.pdf', bytes: (await doc.save()) as Bytes }
}

export const open = (f: FileData) => PDFDocument.load(f.bytes, { updateMetadata: false })
export const pageWidths = async (f: FileData) => (await open(f)).getPages().map((p) => p.getWidth())

/** Reads text back with a different library from the one that wrote it. */
export async function textOf(f: FileData): Promise<string[]> {
  const task = getDocument({ data: f.bytes.slice(), verbosity: 0 })
  const doc = await task.promise
  const out: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent()
    out.push(items.map((t) => ('str' in t ? t.str : '')).join(' ').replace(/\s+/g, ' ').trim())
  }
  await task.destroy()
  return out
}
