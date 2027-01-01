import { degrees } from 'pdf-lib'
import { parsePages } from '../../ranges'
import { UserError } from '../../types'
import { pdfTool, pickPages, view } from '../../pdf'

export default pdfTool({
  id: 'organise-pdf',
  name: 'Organise pages',
  description: 'Reorder, rotate, repeat or delete pages, and add blank ones.',
  options: [
    { key: 'order', label: 'Page order', type: 'text', default: '', placeholder: '3, 1, blank, 2' },
    { key: 'turns', label: 'Rotate (page:degrees)', type: 'text', default: '', placeholder: '2:90, 5:180' },
  ],
  async apply(doc, o) {
    const count = doc.getPageCount()
    const BLANK = -1
    const order: number[] = o.order.trim()
      ? o.order.split(',').flatMap((part: string) => (/^\s*blank\s*$/i.test(part) ? [BLANK] : parsePages(part.trim() || '?', count)))
      : parsePages('', count)
    const turns = new Map<number, number>()
    for (const part of o.turns.split(',').filter((s: string) => s.trim())) {
      const m = /^\s*(\d+)\s*:\s*(90|180|270)\s*$/.exec(part)
      if (!m) throw new UserError(`"${part.trim().slice(0, 40)}" should look like 2:90`)
      turns.set(Number(m[1]) - 1, Number(m[2]))
    }
    const out = await pickPages(doc, order.filter((from) => from !== BLANK))
    order.forEach((from, i) => {
      if (from === BLANK) {
        const { width, height } = view(out.getPage(Math.max(0, i - 1)))
        return void out.insertPage(i, [width, height])
      }
      const page = out.getPage(i)
      page.setRotation(degrees((page.getRotation().angle + (turns.get(from) ?? 0)) % 360))
    })
    return out
  },
})
