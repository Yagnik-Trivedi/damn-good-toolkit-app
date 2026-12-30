import { PDFDocument } from 'pdf-lib'
import { placePage } from '../../placePage'
import { PAGE_SIZES, pageSizeChoices, pdfTool, view } from '../../pdf'

export default pdfTool({
  id: 'page-size',
  name: 'Change page size',
  description: 'Fit every page onto A4, Letter or another paper size.',
  options: [
    { key: 'size', label: 'Paper', type: 'select', default: 'a4', choices: pageSizeChoices },
    { key: 'margin', label: 'Margin', type: 'number', default: 0, min: 0, max: 100, unit: 'pt' },
  ],
  async apply(doc, o) {
    const out = await PDFDocument.create()
    for (const page of doc.getPages()) {
      const v = view(page)
      const [short, long] = PAGE_SIZES[o.size]
      const [w, h] = v.width > v.height ? [long, short] : [short, long]
      await placePage(out.addPage([w, h]), page, o.margin, o.margin, w - 2 * o.margin, h - 2 * o.margin)
    }
    return out
  },
})
