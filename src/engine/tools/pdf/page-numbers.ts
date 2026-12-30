import { parsePages } from '../../ranges'
import { pagesOption, pdfTool, view } from '../../pdf'
import { textPen } from '../../pdfText'

export default pdfTool({
  id: 'page-numbers',
  name: 'Page numbers',
  description: 'Number the pages. Use {n} for the number and {total} for the page count.',
  options: [
    { key: 'format', label: 'Format', type: 'text', default: '{n}', placeholder: 'Page {n} of {total}', required: true },
    {
      key: 'position', label: 'Position', type: 'select', default: 'bottom-center',
      choices: ['bottom-center', 'bottom-right', 'bottom-left', 'top-center', 'top-right', 'top-left'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1).replace('-', ' ') })),
    },
    { key: 'start', label: 'Start at', type: 'number', default: 1, min: 0, max: 100_000 },
    { key: 'size', label: 'Text size', type: 'number', default: 11, min: 5, max: 72, unit: 'pt' },
    pagesOption('Pages to number'),
  ],
  async apply(doc, o) {
    const pages = parsePages(o.pages, doc.getPageCount())
    const pen = await textPen(doc, o.format)
    const [edge, side] = o.position.split('-')
    const last = o.start + pages.length - 1
    for (const [i, index] of pages.entries()) {
      const page = doc.getPage(index)
      const { width, height } = view(page)
      const text = o.format.replaceAll('{n}', String(o.start + i)).replaceAll('{total}', String(last))
      const w = pen.width(text, o.size)
      const margin = 28
      const x = side === 'left' ? margin : side === 'right' ? width - w - margin : (width - w) / 2
      await pen.draw(page, text, x, edge === 'top' ? height - margin - o.size * 0.7 : margin, { size: o.size })
    }
  },
})
