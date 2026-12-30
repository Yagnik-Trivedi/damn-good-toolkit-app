import { degrees } from 'pdf-lib'
import { decode, encode, IMAGE_INPUTS } from '../../codecs'
import { extOf, rename } from '../../names'
import { loadPdf, pagesOption, savePdf, view } from '../../pdf'
import { parsePages } from '../../ranges'
import { type Tool, UserError } from '../../types'

export default {
  id: 'sign-pdf',
  name: 'Sign or add an image',
  description: 'Place your signature, a stamp or a logo on a PDF. See-through PNGs work best.',
  category: 'pdf',
  accept: ['pdf', ...IMAGE_INPUTS],
  mode: 'all',
  options: [
    pagesOption('Pages'),
    { key: 'x', label: 'Left', type: 'number', default: 60, min: 0, max: 100, unit: '%' },
    { key: 'y', label: 'Top', type: 'number', default: 80, min: 0, max: 100, unit: '%' },
    { key: 'width', label: 'Width', type: 'number', default: 30, min: 1, max: 100, unit: '%' },
  ],
  async run(files, o) {
    const pdf = files.find((f) => extOf(f.name) === 'pdf')
    const picture = files.find((f) => extOf(f.name) !== 'pdf')
    if (files.length !== 2 || !pdf || !picture) throw new UserError('Choose one PDF and one image.')
    const doc = await loadPdf(pdf)
    const image = await doc.embedPng(await encode(await decode(picture), 'png'))
    for (const i of new Set(parsePages(o.pages, doc.getPageCount()))) {
      const page = doc.getPage(i)
      const { width, height, turn, place } = view(page)
      const w = (width * o.width) / 100
      const h = (w * image.height) / image.width
      page.drawImage(image, { ...place((width * o.x) / 100, height * (1 - o.y / 100) - h), width: w, height: h, rotate: degrees(turn) })
    }
    return [{ name: rename(pdf.name, 'pdf', '-signed'), bytes: await savePdf(doc) }]
  },
} satisfies Tool
