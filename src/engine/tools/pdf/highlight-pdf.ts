import { BlendMode, degrees, rgb } from 'pdf-lib'
import { parseColor } from '../../options'
import { pdfTool, view } from '../../pdf'
import { parseAreas } from '../../ranges'

export default pdfTool({
  id: 'highlight-pdf',
  name: 'Highlight PDF',
  description: 'Mark important parts with a highlighter, a box or an underline.',
  options: [
    { key: 'areas', label: 'Areas (page: left, top, width, height in %)', type: 'text', default: '', placeholder: '1: 10, 20, 30, 5', required: true },
    { key: 'style', label: 'Style', type: 'select', default: 'marker', choices: [{ value: 'marker', label: 'Highlighter' }, { value: 'box', label: 'Box' }, { value: 'line', label: 'Underline' }] },
    { key: 'color', label: 'Colour', type: 'color', default: '#ffe800' },
  ],
  apply(doc, o) {
    const [r, g, b] = parseColor(o.color).map((v) => v / 255)
    const color = rgb(r, g, b)
    for (const [index, boxes] of parseAreas(o.areas, doc.getPageCount())) {
      const page = doc.getPage(index)
      const { width: W, height: H, turn, place } = view(page)
      for (const [x, y, w, h] of boxes) {
        const at = { ...place((W * x) / 100, H * (1 - (y + h) / 100)), width: (W * w) / 100, height: (H * h) / 100, rotate: degrees(turn) }
        // Multiply darkens like real ink, so the words underneath stay readable.
        if (o.style === 'marker') page.drawRectangle({ ...at, color, blendMode: BlendMode.Multiply })
        else if (o.style === 'box') page.drawRectangle({ ...at, borderColor: color, borderWidth: 1.5 })
        else page.drawRectangle({ ...at, height: 1.5, color })
      }
    }
  },
})
