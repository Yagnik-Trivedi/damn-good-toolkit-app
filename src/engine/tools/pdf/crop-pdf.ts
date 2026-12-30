import { parsePages } from '../../ranges'
import { pagesOption, pdfTool, view } from '../../pdf'

export default pdfTool({
  id: 'crop-pdf',
  name: 'Crop margins',
  description: 'Hide the edges of every page. The hidden part stays in the file, so use Redact for private content.',
  options: [
    { key: 'top', label: 'Top', type: 'number', default: 5, min: 0, max: 45, unit: '%' },
    { key: 'right', label: 'Right', type: 'number', default: 5, min: 0, max: 45, unit: '%' },
    { key: 'bottom', label: 'Bottom', type: 'number', default: 5, min: 0, max: 45, unit: '%' },
    { key: 'left', label: 'Left', type: 'number', default: 5, min: 0, max: 45, unit: '%' },
    pagesOption(),
  ],
  apply(doc, o) {
    for (const i of new Set(parsePages(o.pages, doc.getPageCount()))) {
      const page = doc.getPage(i)
      const { width, height, place } = view(page)
      const a = place((width * o.left) / 100, (height * o.bottom) / 100)
      const b = place(width * (1 - o.right / 100), height * (1 - o.top / 100))
      page.setCropBox(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y))
    }
  },
})
