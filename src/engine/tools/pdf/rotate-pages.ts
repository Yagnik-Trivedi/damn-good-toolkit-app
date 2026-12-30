import { degrees } from 'pdf-lib'
import { parsePages } from '../../ranges'
import { pagesOption, pdfTool } from '../../pdf'

export default pdfTool({
  id: 'rotate-pages',
  name: 'Rotate pages',
  description: 'Turn all or some pages.',
  options: [
    { key: 'angle', label: 'Turn', type: 'select', default: '90', choices: [{ value: '90', label: 'Right' }, { value: '270', label: 'Left' }, { value: '180', label: 'Upside down' }] },
    pagesOption(),
  ],
  apply(doc, o) {
    for (const i of new Set(parsePages(o.pages, doc.getPageCount()))) {
      const page = doc.getPage(i)
      page.setRotation(degrees((page.getRotation().angle + Number(o.angle)) % 360))
    }
  },
})
