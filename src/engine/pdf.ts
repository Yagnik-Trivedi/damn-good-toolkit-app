import { PDFDocument, type PDFPage } from 'pdf-lib'
import { rename } from './names'
import { type Bytes, type FileData, type OptionDef, type OptionValues, type Tool, UserError } from './types'

export async function loadPdf({ name, bytes }: FileData): Promise<PDFDocument> {
  let doc: PDFDocument
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: false })
    doc.getPageCount()
  } catch (e) {
    if (/encrypted/i.test(String(e))) throw new UserError(`${name} has a password. Use "Remove password" first.`)
    throw new UserError(`${name} could not be read. Try "Repair PDF".`, { cause: e })
  }
  if (!doc.getPageCount()) throw new UserError(`${name} has no pages.`)
  return doc
}

export const savePdf = async (doc: PDFDocument) => (await doc.save()) as Bytes

/** Copies pages into a new file, so content of pages left behind is really gone. */
export async function pickPages(src: PDFDocument, pages: number[]): Promise<PDFDocument> {
  if (!pages.length) throw new UserError('No pages would be left.')
  const out = await PDFDocument.create()
  // Copy each page once per use: a page object may appear only once in a file.
  for (const page of await out.copyPages(src, pages)) out.addPage(page)
  return out
}

interface Spec {
  id: string
  name: string
  description: string
  options?: OptionDef[]
  /** Change doc in place, or return a new one. */
  apply(doc: PDFDocument, options: OptionValues): Promise<PDFDocument | void> | PDFDocument | void
}

/** Wraps a change to one PDF with loading and saving. */
export const pdfTool = ({ id, name, description, options = [], apply }: Spec): Tool => ({
  id, name, description, options, category: 'pdf', accept: ['pdf'], mode: 'each',
  async run([file], o) {
    const doc = await loadPdf(file)
    return [{ name: rename(file.name, 'pdf', `-${id.replace(/-pdf$/, '')}`), bytes: await savePdf((await apply(doc, o)) ?? doc) }]
  },
})

export const pagesOption = (label = 'Pages'): OptionDef => ({ key: 'pages', label, type: 'text', default: '', placeholder: 'All, or 1-3, 5, 8-' })

/** A page as the reader sees it, with rotation and cropping already accounted for. */
export function view(page: PDFPage) {
  const box = page.getCropBox()
  const turn = ((page.getRotation().angle % 360) + 360) % 360
  const [width, height] = turn % 180 ? [box.height, box.width] : [box.width, box.height]
  const place = (x: number, y: number) => {
    const [px, py] = turn === 90 ? [box.width - y, x] : turn === 180 ? [box.width - x, box.height - y] : turn === 270 ? [y, box.height - x] : [x, y]
    return { x: box.x + px, y: box.y + py }
  }
  return { width, height, turn, place }
}

export const PAGE_SIZES: Record<string, [number, number]> = {
  a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008], a3: [841.89, 1190.55], a5: [419.53, 595.28],
}
export const pageSizeChoices = Object.keys(PAGE_SIZES).map((k) => ({ value: k, label: k.length === 2 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1) }))
