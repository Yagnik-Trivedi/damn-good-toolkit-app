import { degrees } from 'pdf-lib'
import { parsePages } from '../../ranges'
import { UserError } from '../../types'
import { pdfTool, pickPages } from '../../pdf'

export default pdfTool({
  id: 'organise-pdf',
  name: 'Organise pages',
  description: 'Reorder, rotate, repeat or delete pages.',
  options: [
    { key: 'order', label: 'Page order', type: 'text', default: '', placeholder: '3, 1, 2' },
    { key: 'turns', label: 'Rotate (page:degrees)', type: 'text', default: '', placeholder: '2:90, 5:180' },
  ],
  async apply(doc, o) {
    const order = parsePages(o.order, doc.getPageCount())
    const turns = new Map<number, number>()
    for (const part of o.turns.split(',').filter((s: string) => s.trim())) {
      const m = /^\s*(\d+)\s*:\s*(90|180|270)\s*$/.exec(part)
      if (!m) throw new UserError(`"${part.trim()}" should look like 2:90`)
      turns.set(Number(m[1]) - 1, Number(m[2]))
    }
    const out = await pickPages(doc, order)
    order.forEach((from, i) => {
      const page = out.getPage(i)
      page.setRotation(degrees((page.getRotation().angle + (turns.get(from) ?? 0)) % 360))
    })
    return out
  },
})
