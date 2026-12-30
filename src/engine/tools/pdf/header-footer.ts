import { parsePages } from '../../ranges'
import { UserError } from '../../types'
import { drawText, helvetica, pagesOption, pdfTool, view } from '../../pdf'

export default pdfTool({
  id: 'header-footer',
  name: 'Header and footer',
  description: 'Print the same text at the top or bottom of every page.',
  options: [
    { key: 'header', label: 'Header', type: 'text', default: '' },
    { key: 'footer', label: 'Footer', type: 'text', default: '' },
    { key: 'size', label: 'Text size', type: 'number', default: 10, min: 5, max: 72, unit: 'pt' },
    { key: 'color', label: 'Colour', type: 'color', default: '#555555' },
    pagesOption(),
  ],
  async apply(doc, o) {
    if (!o.header && !o.footer) throw new UserError('Enter a header or a footer.')
    const font = await helvetica(doc, o.header + o.footer)
    for (const i of new Set(parsePages(o.pages, doc.getPageCount()))) {
      const page = doc.getPage(i)
      const { width, height } = view(page)
      const centre = (text: string) => (width - font.widthOfTextAtSize(text, o.size)) / 2
      if (o.header) drawText(page, font, o.header, centre(o.header), height - 28 - o.size * 0.7, o as never)
      if (o.footer) drawText(page, font, o.footer, centre(o.footer), 28, o as never)
    }
  },
})
