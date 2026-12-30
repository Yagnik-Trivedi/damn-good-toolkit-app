import { PDFDocument } from 'pdf-lib'
import { rename } from '../../names'
import { savePdf } from '../../pdf'
import { qpdf } from '../../qpdf'
import { type Bytes, type Tool, UserError } from '../../types'

export default {
  id: 'repair-pdf',
  name: 'Repair PDF',
  description: 'Rebuild a PDF that will not open properly.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [],
  async run([file]) {
    let bytes: Bytes
    try {
      bytes = await qpdf(file, ['--object-streams=generate'])
    } catch (e) {
      if (e instanceof UserError && /password/i.test(e.message)) throw e
      // qpdf needs the summary at the end of the file. pdf-lib can rebuild it by scanning for pages.
      const doc = await PDFDocument.load(file.bytes, { throwOnInvalidObject: false }).catch(() => null)
      if (!doc?.catalog || !doc.getPageCount()) throw new UserError(`${file.name} is too damaged to repair.`, { cause: e })
      bytes = await savePdf(doc)
    }
    return [{ name: rename(file.name, 'pdf', '-repaired'), bytes }]
  },
} satisfies Tool
