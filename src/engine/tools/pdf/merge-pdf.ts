import { PDFDocument } from 'pdf-lib'
import type { Tool } from '../../types'
import { loadPdf, savePdf } from '../../pdf'

export default {
  id: 'merge-pdf',
  name: 'Merge PDFs',
  description: 'Combine any number of PDFs into one.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'all',
  options: [],
  async run(files) {
    const out = await PDFDocument.create()
    for (const file of files) {
      const doc = await loadPdf(file)
      for (const page of await out.copyPages(doc, doc.getPageIndices())) out.addPage(page)
    }
    return [{ name: 'merged.pdf', bytes: await savePdf(out) }]
  },
} satisfies Tool
