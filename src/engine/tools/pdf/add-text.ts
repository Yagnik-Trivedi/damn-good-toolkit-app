import { pagesOption, pdfTool, view } from '../../pdf'
import { textPen } from '../../pdfText'
import { parsePages } from '../../ranges'

export default pdfTool({
  id: 'add-text',
  name: 'Add text to PDF',
  description: 'Type a name, date or note anywhere on a page.',
  options: [
    { key: 'text', label: 'Text', type: 'text', default: '', required: true },
    { key: 'x', label: 'Left', type: 'number', default: 10, min: 0, max: 100, unit: '%' },
    { key: 'y', label: 'Top', type: 'number', default: 10, min: 0, max: 100, unit: '%' },
    { key: 'size', label: 'Text size', type: 'number', default: 14, min: 4, max: 200, unit: 'pt' },
    { key: 'color', label: 'Colour', type: 'color', default: '#000000' },
    pagesOption(),
  ],
  async apply(doc, o) {
    const pen = await textPen(doc, o.text)
    for (const i of new Set(parsePages(o.pages, doc.getPageCount()))) {
      const page = doc.getPage(i)
      const { width, height } = view(page)
      await pen.draw(page, o.text, (width * o.x) / 100, height * (1 - o.y / 100) - o.size * 0.75, { size: o.size, color: o.color })
    }
  },
})
