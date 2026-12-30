import { parsePages } from '../../ranges'
import { pdfTool, pickPages } from '../../pdf'

export default pdfTool({
  id: 'delete-pages',
  name: 'Delete pages',
  description: 'Remove pages you do not need. Their content is really deleted.',
  options: [
    { key: 'pages', label: 'Pages to delete', type: 'text', default: '', placeholder: '2, 5-7', required: true },
  ],
  apply(doc, o) {
    const drop = new Set(parsePages(o.pages, doc.getPageCount()))
    return pickPages(doc, doc.getPageIndices().filter((i) => !drop.has(i)))
  },
})
