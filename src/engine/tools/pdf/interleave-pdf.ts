import { PDFDocument } from 'pdf-lib'
import { type Tool, UserError } from '../../types'
import { loadPdf, savePdf } from '../../pdf'

export default {
  id: 'interleave-pdf',
  name: 'Combine two-sided scans',
  description: 'Mix a PDF of front pages with a PDF of back pages.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'all',
  options: [
    { key: 'reversed', label: 'Second file is in reverse order', type: 'boolean', default: true },
  ],
  async run(files, o) {
    if (files.length !== 2) throw new UserError('Choose exactly two PDFs: fronts first, then backs.')
    const [fronts, backs] = await Promise.all(files.map(loadPdf))
    const out = await PDFDocument.create()
    const a = await out.copyPages(fronts, fronts.getPageIndices())
    const b = await out.copyPages(backs, o.reversed ? backs.getPageIndices().reverse() : backs.getPageIndices())
    for (let i = 0; i < Math.max(a.length, b.length); i++) for (const page of [a[i], b[i]]) if (page) out.addPage(page)
    return [{ name: 'combined.pdf', bytes: await savePdf(out) }]
  },
} satisfies Tool
