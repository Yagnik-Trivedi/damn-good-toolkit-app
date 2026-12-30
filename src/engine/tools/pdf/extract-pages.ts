import { parsePages } from '../../ranges'
import { pagesOption, pdfTool, pickPages } from '../../pdf'

export default pdfTool({
  id: 'extract-pages',
  name: 'Extract pages',
  description: 'Save only the pages you choose as a new PDF.',
  options: [
    pagesOption('Pages to keep'),
  ],
  apply: (doc, o) => pickPages(doc, parsePages(o.pages, doc.getPageCount())),
})
