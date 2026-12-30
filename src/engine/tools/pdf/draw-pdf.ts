import { LineCapStyle, rgb } from 'pdf-lib'
import { parseColor } from '../../options'
import { pdfTool, view } from '../../pdf'
import { parseStrokes } from '../../ranges'

export default pdfTool({
  id: 'draw-pdf',
  name: 'Draw on PDF',
  description: 'Write or draw freehand on a page.',
  options: [
    // The interface builds this from the pen. Points are percentages from the top left.
    { key: 'strokes', label: 'Lines (page: left top, left top, ...)', type: 'text', default: '', placeholder: '1: 10 20, 30 40, 50 20', required: true },
    { key: 'color', label: 'Colour', type: 'color', default: '#1a3fd4' },
    { key: 'width', label: 'Thickness', type: 'number', default: 2, min: 0.5, max: 40, step: 0.5, unit: 'pt' },
    { key: 'opacity', label: 'Opacity', type: 'number', default: 100, min: 5, max: 100, unit: '%' },
  ],
  apply(doc, o) {
    const [r, g, b] = parseColor(o.color).map((v) => v / 255)
    for (const { page: index, points } of parseStrokes(o.strokes, doc.getPageCount())) {
      const page = doc.getPage(index)
      const { width, height, place } = view(page)
      const p = points.map(([x, y]) => {
        const at = place((width * x) / 100, height * (1 - y / 100))
        return [at.x, -at.y] // SVG paths count downwards
      })
      // Curving through the middle of each pair of points hides the corners of a shaky hand.
      let path = `M ${p[0]}`
      for (let i = 1; i < p.length - 1; i++) path += ` Q ${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`
      const [x, y] = p.at(-1)!
      path += ` L ${x + (p.length === 1 ? 0.01 : 0)},${y}` // a dot needs some length to be drawn
      page.drawSvgPath(path, { x: 0, y: 0, borderColor: rgb(r, g, b), borderWidth: o.width, borderOpacity: o.opacity / 100, borderLineCap: LineCapStyle.Round })
    }
  },
})
