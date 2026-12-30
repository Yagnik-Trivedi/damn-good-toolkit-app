import { parsePages } from '../../ranges'
import { pagesOption, pdfTool, view } from '../../pdf'
import { textPen } from '../../pdfText'

export default pdfTool({
  id: 'watermark-pdf',
  name: 'Watermark PDF',
  description: 'Write see-through text across every page.',
  options: [
    { key: 'text', label: 'Text', type: 'text', default: 'CONFIDENTIAL', required: true },
    { key: 'opacity', label: 'Opacity', type: 'number', default: 18, min: 1, max: 100, unit: '%' },
    { key: 'color', label: 'Colour', type: 'color', default: '#cc0000' },
    pagesOption(),
  ],
  async apply(doc, o) {
    const pen = await textPen(doc, o.text, true)
    for (const i of new Set(parsePages(o.pages, doc.getPageCount()))) {
      const page = doc.getPage(i)
      const { width, height } = view(page)
      const angle = Math.atan2(height, width)
      const size = Math.min((0.8 * Math.hypot(width, height)) / pen.width(o.text, 1), Math.min(width, height) / 4)
      const half = pen.width(o.text, size) / 2
      const drop = size * 0.35 // centres the letters, which sit above the baseline
      const x = width / 2 - half * Math.cos(angle) + drop * Math.sin(angle)
      const y = height / 2 - half * Math.sin(angle) - drop * Math.cos(angle)
      await pen.draw(page, o.text, x, y, { size, color: o.color, opacity: o.opacity / 100, angle: (angle * 180) / Math.PI })
    }
  },
})
