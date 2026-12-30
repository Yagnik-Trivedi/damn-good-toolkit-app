import { PDFDocument } from 'pdf-lib'
import { placePage } from '../../placePage'
import { PAGE_SIZES, pageSizeChoices, pdfTool } from '../../pdf'

export default pdfTool({
  id: 'pages-per-sheet',
  name: 'Several pages per sheet',
  description: 'Print 2, 4, 6 or 9 pages on each sheet to save paper.',
  options: [
    { key: 'count', label: 'Pages per sheet', type: 'select', default: '2', choices: ['2', '4', '6', '9'].map((v) => ({ value: v, label: v })) },
    { key: 'size', label: 'Paper', type: 'select', default: 'a4', choices: pageSizeChoices },
  ],
  async apply(doc, o) {
    const [cols, rows] = ({ 2: [2, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3] } as Record<string, number[]>)[o.count]
    const [short, long] = PAGE_SIZES[o.size]
    const [w, h] = cols > rows ? [long, short] : [short, long]
    const gap = 14
    const cell = { w: (w - gap * (cols + 1)) / cols, h: (h - gap * (rows + 1)) / rows }
    const out = await PDFDocument.create()
    for (const [n, page] of doc.getPages().entries()) {
      const slot = n % (cols * rows)
      const sheet = slot ? out.getPage(out.getPageCount() - 1) : out.addPage([w, h])
      const row = Math.floor(slot / cols)
      await placePage(sheet, page, gap + (slot % cols) * (cell.w + gap), h - (row + 1) * (cell.h + gap), cell.w, cell.h)
    }
    return out
  },
})
