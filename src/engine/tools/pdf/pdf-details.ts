import { PDFName } from 'pdf-lib'
import { pdfTool, pickPages } from '../../pdf'

export default pdfTool({
  id: 'pdf-details',
  name: 'Edit document details',
  description: 'Change or clear the title, author and other hidden details.',
  options: [
    { key: 'title', label: 'Title', type: 'text', default: '' },
    { key: 'author', label: 'Author', type: 'text', default: '' },
    { key: 'subject', label: 'Subject', type: 'text', default: '' },
    { key: 'keywords', label: 'Keywords', type: 'text', default: '' },
  ],
  async apply(doc, o) {
    // A fresh file carries over no old details, XML metadata, attachments or scripts.
    const out = await pickPages(doc, doc.getPageIndices())
    for (const page of out.getPages()) for (const key of ['Metadata', 'PieceInfo', 'LastModified']) page.node.delete(PDFName.of(key))
    out.setProducer('')
    out.setCreator('')
    if (o.title) out.setTitle(o.title)
    if (o.author) out.setAuthor(o.author)
    if (o.subject) out.setSubject(o.subject)
    if (o.keywords) out.setKeywords([o.keywords])
    return out
  },
})
