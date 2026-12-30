import { parsePages } from '../../ranges'
import { pagesOption, pdfTool, view } from '../../pdf'

export default pdfTool({
  id: 'insert-blank',
  name: 'Insert blank pages',
  description: 'Add empty pages after the pages you choose.',
  options: [
    pagesOption('Add after pages'),
  ],
  apply(doc, o) {
    // Work backwards so earlier page numbers stay correct.
    for (const i of [...new Set(parsePages(o.pages, doc.getPageCount()))].sort((a, b) => b - a)) {
      const { width, height } = view(doc.getPage(i))
      doc.insertPage(i + 1, [width, height])
    }
  },
})
