import { pdfTool, pickPages } from '../../pdf'

export default pdfTool({
  id: 'reverse-pdf',
  name: 'Reverse page order',
  description: 'Put the last page first. Handy for scans.',
  apply: (doc) => pickPages(doc, doc.getPageIndices().reverse()),
})
