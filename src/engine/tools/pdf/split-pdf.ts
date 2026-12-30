import { rename } from '../../names'
import { parseGroups } from '../../ranges'
import type { FileData, Tool } from '../../types'
import { loadPdf, pickPages, savePdf } from '../../pdf'

export default {
  id: 'split-pdf',
  name: 'Split PDF',
  description: 'Cut a PDF into several files.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    { key: 'by', label: 'Split', type: 'select', default: 'every', choices: [{ value: 'every', label: 'Every few pages' }, { value: 'ranges', label: 'By page ranges' }] },
    { key: 'every', label: 'Pages per file', type: 'number', default: 1, min: 1, max: 10_000 },
    { key: 'ranges', label: 'Ranges, one file each', type: 'text', default: '', placeholder: '1-3, 4-10, 11-' },
  ],
  async run([file], o) {
    const doc = await loadPdf(file)
    const count = doc.getPageCount()
    const groups = o.by === 'ranges'
      ? parseGroups(o.ranges, count)
      : Array.from({ length: Math.ceil(count / o.every) }, (_, g) => doc.getPageIndices().slice(g * o.every, (g + 1) * o.every))
    const digits = String(groups.length).length
    const out: FileData[] = []
    for (const [i, pages] of groups.entries())
      out.push({ name: rename(file.name, 'pdf', `-${String(i + 1).padStart(digits, '0')}`), bytes: await savePdf(await pickPages(doc, pages)) })
    return out
  },
} satisfies Tool
