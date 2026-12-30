import { rename } from '../../names'
import { withPages } from '../../render'
import { toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

export default {
  id: 'pdf-to-text',
  name: 'PDF to text',
  description: 'Copy all the words out of a PDF into a text file.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [{ key: 'marks', label: 'Mark where each page starts', type: 'boolean', default: false }],
  run: ([file], o, { progress }) =>
    withPages(file, async (count, page) => {
      const pages: string[] = []
      for (let i = 0; i < count; i++) {
        const { items } = await (await page(i)).getTextContent()
        pages.push(items.map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : '')).join('').trim())
        progress((i + 1) / count)
      }
      if (!pages.some(Boolean)) throw new UserError(`${file.name} has no text in it. It is probably a scan, so it needs text recognition.`)
      const text = pages.map((p, i) => (o.marks ? `--- Page ${i + 1} ---\n${p}` : p)).join('\n\n')
      return [{ name: rename(file.name, 'txt'), bytes: toBytes(text + '\n') }]
    }),
} satisfies Tool
